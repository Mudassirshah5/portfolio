"""Exercise the local emulator's inbox with fake data and simulated notifications."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
base='https://127.0.0.1:3043'
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(ignore_https_errors=True,reduced_motion='reduce')
 p.set_default_timeout(7000)
 p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('dialog',lambda d:d.accept())
 p.goto(base+'/#contact')
 for k,v in dict(sender='Sample Founder',email='visitor@example.org',phone='+92 123 4567890',subject='Retry demo',message='Example partnership <b>sample</b> message').items():p.fill('[name='+k+']',v)
 p.click('#inquiry [type=submit]')
 p.wait_for_selector('output:text("inbox")')
 p.goto(base+'/admin/')
 p.fill('#login [name=email]','editor@example.invalid')
 p.fill('#login [name=password]',(Path(sys.argv[1])/'password').read_text().strip())
 p.click('#login button[type=submit]')
 p.wait_for_selector('.unread-count:text("1")')
 p.click('[data-view=messages]')
 p.wait_for_selector('.mail-card:has-text("failed")')
 p.fill('#mailSearch','missing')
 assert not p.is_visible('.mail-card')
 p.fill('#mailSearch','visitor')
 p.click('.mail-toggle')
 p.wait_for_selector('.mail-body')
 assert '<b>sample</b>' in p.inner_text('.mail-body')
 p.click('button:text("Retry notification")')
 p.wait_for_selector('.mail-body:has-text("Simulated")')
 for width in [1366,768,390,320]:
  p.set_viewport_size(dict(width=width,height=900))
  assert p.evaluate("innerWidth===document.documentElement.scrollWidth"),width
 p.click('button:text("Mark unread")')
 p.wait_for_selector('.unread-count:text("1")',state='attached')
 p.click('button:text-is("Archive")')
 p.wait_for_selector('.mail-card',state='hidden')
 p.select_option('#mailFilter','archived')
 p.click('.mail-toggle')
 p.click('button:text-is("Restore")')
 p.wait_for_selector('.mail-card',state='hidden')
 p.select_option('#mailFilter','inbox')
 p.click('.mail-toggle')
 p.click('.mail-actions button:text-is("Delete")')
 p.wait_for_selector('.mail-card',state='hidden')
 assert not errors,errors
 print('Inbox passed')

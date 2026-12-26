from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 size=dict(width=1366,height=768)
 p=b.new_page(viewport=size,record_video_dir=sys.argv[1],record_video_size=size)
 p.route("https://**/*", lambda r:r.abort())
 p.goto('http://127.0.0.1:3042/')
 p.evaluate('document.fonts.ready')
 def pause(n=900):p.wait_for_timeout(n)
 def go(sel):
  target=p.locator(sel).first
  target.hover()
  pause(400)
  target.click()
  pause()
 pause(1200)
 go('#theme')
 go('#theme')
 p.evaluate("document.querySelector('#projects').scrollIntoView()")
 pause()
 p.locator('article .stretch').first.hover();pause(550)
 go('#projects .all')
 go('[data-filter="Tech & AI"]')
 go('article:visible .stretch')
 p.evaluate("scrollBy({top:620,behavior:'smooth'})");pause(1250)
 p.evaluate("scrollTo(0,0)");pause()
 go('nav [href="certifications.html"]')
 go('.certificate')
 pause()
 p.keyboard.press('Escape');pause()
 p.evaluate("scrollTo(0,0)");pause()
 go('.nav-logo')
 pause()
 v=p.video
 p.close();v.save_as(str(Path(sys.argv[1])/'demo.webm'));b.close()

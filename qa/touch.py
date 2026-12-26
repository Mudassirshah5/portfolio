from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width,height,dpr in [(360,800,3),(412,915,2.625),(1366,768,1)]:
  p=b.new_page(viewport=dict(width=width,height=height),is_mobile=width<500,has_touch=True,device_scale_factor=dpr)
  session=p.context.new_cdp_session(p)
  session.send('Emulation.setCPUThrottlingRate',dict(rate=4))
  p.set_default_timeout(12000)
  p.goto('http://127.0.0.1:3042/')
  p.tap('#theme')
  if width<500:p.tap('#menu')
  p.tap('nav [href="projects.html"]')
  p.wait_for_url('**/projects.html')
  assert p.locator('html.dark').count()
  p.locator('[data-filter]').nth(1).tap()
  p.locator('.stretch:visible').first.tap()
  p.wait_for_url('**/project-*.html')
  p.evaluate('Object.defineProperty(navigator,"share",{value:async data=>window.shared=data.url})')
  p.tap('#share')
  assert p.evaluate('window.shared')==p.url
  p.goto('http://127.0.0.1:3042/certifications.html')
  p.locator('.certificate').first.tap()
  p.tap('#close-cert')
  assert not p.is_visible('dialog')
  p.goto('http://127.0.0.1:3042/')
  p.locator('.discipline').first.tap()
  p.wait_for_url('**/skills.html?category=*')
  assert 0<p.locator('article:visible').count()<39
  p.tap('footer [href="#home"]')
  p.wait_for_function('scrollY<10')
  print(width,height,dpr,'4x CPU slowdown passed')
  p.close()

from playwright.sync_api import sync_playwright
import glob,os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 p.on('pageerror',lambda err:print(err))
 p.route('https://**/*',lambda r:r.abort())
 for f in glob.glob('dist/*.html'):
  p.goto('http://localhost:8041/'+os.path.basename(f))
  assert p.locator('h1').count()==1
  for a in p.locator('a').evaluate_all('(els)=>els.map(a=>a.getAttribute("href"))'):
   if ':' not in a: assert os.path.exists('dist/'+a.split('#')[0].split('?')[0]),a
  for width in [320,375,390,768,1024,1440]:
   p.set_viewport_size({'width':width,'height':850})
   assert p.evaluate('document.documentElement.scrollWidth')<=width,(f,width)
   p.locator('#theme').click()
   if width==320:
    p.locator('#menu').click()
    assert p.locator('nav').is_visible()
    p.locator('#menu').click()
  if p.locator('#filter').count():
   p.select_option('#filter',index=1)
   assert 0<p.locator('article:visible').count()<p.locator('article').count()
  if f=='dist/index.html':p.screenshot(path='home-check.png')
  if f=='dist/cv.html':
   p.pdf(path='print-check.pdf',format='A4')
   with p.expect_download() as download:p.click('#ats')
   assert download.value.path().stat().st_size>500
 print('Checked',len(glob.glob('dist/*.html')))

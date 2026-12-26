from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
base='http://127.0.0.1:3042/'
files=sorted(x.name for x in Path('dist').glob('*.html'))
errors=[]
with sync_playwright() as w:
 name=sys.argv[1]
 b=getattr(w,name).launch(timeout=20000,**(dict(executable_path='/usr/bin/chromium',args=['--no-sandbox']) if name=='chromium' else {}))
 print(name,b.version,flush=True)
 def page(js):
  p=b.new_page(java_script_enabled=js,reduced_motion='reduce')
  p.set_default_timeout(8000)
  p.on('pageerror',lambda err:errors.append(str(err)))
  p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
  def reject(r):
   errors.append(r.request.url);r.abort()
  p.route('https://**/*',reject)
  return p
 p=page(True)
 for f in files:
  if name=="firefox":print(f,flush=True)
  p.goto(base+f)
  p.evaluate('document.fonts.ready')
  assert p.locator('h1').count()==1
  for width in [320,360,375,390,412,768,1024,1366,1440,1920,2560]:
   p.set_viewport_size(dict(width=width,height=800 if width==360 else 900))
   for dark in [True,False]:
    if f=='404.html':p.emulate_media(color_scheme='dark' if dark else 'light')
    horizontal=p.evaluate("""dark=>{
     if(document.querySelector('#theme')&&document.documentElement.classList.contains('dark')!==dark)document.querySelector('#theme').click()
     for(const img of document.images)if(img.src)img.loading='eager'
     return document.documentElement.scrollWidth-innerWidth
    }""",dark)
    if horizontal>0:errors.append((f,width,dark,horizontal))
  p.wait_for_function("Array.from(document.images).every(i=>!i.src||i.complete)")
  assert p.evaluate("Array.from(document.images).every(i=>!i.src||i.naturalWidth)"),f
 print('layouts',len(files)*22,errors[:5],flush=True)
 p.set_viewport_size(dict(width=375,height=810))
 p.goto(base)
 p.click('#menu');assert p.is_visible('nav') and p.get_attribute('#menu','aria-expanded')=='true'
 p.keyboard.press('Escape');assert not p.is_visible('nav')
 p.evaluate("window.open=u=>window.last=u")
 p.fill('[name=sender]','  ');p.fill('[name=message]','Hello & welcome')
 p.click('form button');assert not p.evaluate('window.last')
 p.fill('[name=sender]','Local User')
 for sel,prefix in [('[value=mail]','mailto:'),('[value=wa]','https://wa.me/')]:
  p.click(sel);url=p.evaluate('window.last');assert url.startswith(prefix) and '%26' in url
 for key,n in [('projects',13),('skills',39),('certifications',10),('blog',3)]:
  p.goto(base+key+'.html')
  cards=p.locator('article:visible')
  buttons=p.locator('[data-filter]')
  buttons.evaluate_all('(b)=>{b[1].click();b[0].click()}')
  p.wait_for_timeout(225);assert cards.count()==n
  p.fill('#search','no-match-123');assert cards.count()==0
  p.fill('#search','')
  for i in range(1,buttons.count()):
   buttons.nth(i).click();assert cards.count()>0
 p.goto(base+'certifications.html')
 for a in p.locator('a.certificate').all():
  a.focus();p.keyboard.press('Enter');p.wait_for_selector('dialog[open]')
  p.keyboard.press('Escape');p.wait_for_selector('dialog',state='hidden')
  assert a.evaluate('a=>a===document.activeElement')
 p.goto(base+'cv.html')
 p.evaluate("window.print=()=>window.printed=true");p.click('#print');assert p.evaluate('window.printed')
 with p.expect_download() as download:p.click('#ats')
 text=download.value.path().read_text()
 assert 'Velocity Bikes' in text and '127.0.0.1' not in text
 p.close()
 p=page(False);p.set_viewport_size(dict(width=320,height=800))
 for f in files:
  if name=="firefox":print(f,flush=True)
  p.goto(base+f)
  assert p.is_visible('h1') and p.is_visible('nav'),f
  key=f.split('.')[0]
  if key in ['projects','skills','blog','certifications']:
   assert p.locator('article:visible').count()==dict(projects=13,skills=39,blog=3,certifications=10)[key]
 assert not errors,errors[:10]
 print(name,'passed, including no-script',flush=True)

"""Capture both themes of all routes or the local test editor, with no external requests."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json,re
out=Path(sys.argv[1])
admin=len(sys.argv)>2
out.mkdir(exist_ok=True,parents=True)
base='https://127.0.0.1:3043/' if admin else 'http://127.0.0.1:3042/'
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(ignore_https_errors=True,reduced_motion="reduce")
 def media(r):
  if r.request.url.startswith(base):return r.continue_()
  url=re.sub('/image/upload/f_auto,[^/]+/', '/image/upload/',r.request.url)
  if admin and url in paths:return r.fulfill(path=str(paths[url]))
  return r.abort()
 if admin:
  backup=Path(sys.argv[3])
  paths={x['url']:backup/x['file'] for x in json.loads((backup/'media-index.json').read_text()) if x['file']}
 p.route('https://**/*',media)
 p.set_default_timeout(10000)
 if admin:
  p.goto(base+'admin/')
  p.fill('#login [name=email]','editor@example.invalid')
  p.fill('#login [name=password]',Path(sys.argv[2]+'/password').read_text().strip())
  p.click('#login button[type=submit]')
  p.wait_for_selector('main:visible')
 for width,height in [(360,800),(768,1024),(1366,768),(1920,1080)]:
  p.set_viewport_size(dict(width=width,height=height))
  pages=['dashboard','projects','profile','settings','analytics'] if admin else [x.stem for x in sorted(Path('dist').glob('*.html'))]
  for key in pages:
   if admin:
    if p.is_visible('#jump'):p.select_option('#jump',key)
    else:p.click('[data-view='+key+']')
   else:
    p.goto(base+key+'.html')
    p.evaluate("Promise.all([...document.images].filter(i=>i.src).map(i=>{i.loading='eager';return i.decode()}))")
   p.mouse.move(1,1)
   for theme in ['light','dark']:
    p.emulate_media(color_scheme=theme,reduced_motion="reduce")
    p.evaluate("dark=>{document.documentElement.classList.toggle('dark',dark);scrollTo(0,0);return document.fonts.ready}",theme=='dark')
    p.wait_for_timeout(45)
    problems=p.evaluate("""()=>[...document.querySelectorAll('h1,h2,h3,button,a,article,section')].filter(n=>!n.matches(".skip,.sr-only") && n.offsetWidth && n.scrollWidth>n.clientWidth+2 && getComputedStyle(n).display!='inline').map(n=>[n.tagName,n.className,n.scrollWidth,n.clientWidth])""")
    if problems:print('review',key,width,problems[:3])
    file=out/(('editor-' if admin else '')+key+'-'+str(width)+'-'+theme)
    p.screenshot(path=str(file)+'.jpg',type="jpeg",quality=83,full_page=False)
    if width==360 and key=='index' or width==1366 and key=='index':
     p.screenshot(path=str(file)+'-full.jpg',type='jpeg',quality=83,full_page=True)
  print('captured',width,len(pages)*2,flush=True)

"""Run with a disposable local editor and Firestore emulator. No production traffic."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
host="https://127.0.0.1:3043"
pages="https://mudassirshah5.github.io/portfolio/"
api="https://portfolio-7qpk.onrender.com/"
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 ctx=b.new_context(ignore_https_errors=True,reduced_motion="reduce")
 p=ctx.new_page()
 errors=[]
 p.on("console",lambda msg:print(msg.text[:170]) if msg.type=="error" else None)
 p.on("pageerror",lambda e:errors.append(str(e)))
 def route(r):
  url=r.request.url.split('?')[0]
  if url.startswith(pages):
   f=Path('dist')/(url[len(pages):] or 'index.html')
   if f.is_dir():f=f/'index.html'
   if f.is_file():return r.fulfill(path=f)
   return r.fulfill(path='dist/404.html',status=404)
  if url.startswith(api):
   return r.fulfill(response=r.fetch(url=host+'/'+r.request.url[len(api):]))
  r.abort()
 p.route('**/*',route)
 def post(path,data):
  result=ctx.request.post(host+'/manage/'+path,data=data,headers={'Origin':host,'X-Portfolio':'editor'})
  assert result.ok,result.status
  return result.json()
 post('login',dict(email='editor@example.invalid',password=(Path(sys.argv[1])/'password').read_text().strip()))
 state=ctx.request.get(host+'/manage/data').json()
 data=state['data']
 data['profile'][0]['intro']='Approved test introduction'
 data['projects'][0]['id']='new-project'
 data['projects'][0]['title']='Updated example project'
 saved=post('save',dict(data=data,revision=state['revision']))
 data=saved["data"]
 data['profile'][0]['pending']={**data['profile'][0],'intro':'DRAFT MUST STAY PRIVATE'}
 draft=post('save',dict(data=data,revision=saved['revision']))
 assert draft['publicRevision']==saved['revision']
 for path,match in [('', 'Approved test introduction'),('projects.html','Updated example project'),('project-new-project.html','Updated example project')]:
  p.goto(pages+path)
  p.wait_for_selector('html[data-version="'+saved['revision']+'"]',timeout=8000)
  assert match in p.inner_text('body')
  assert 'DRAFT MUST STAY PRIVATE' not in p.content()
  p.click('#theme')
  if path=='projects.html':
   p.fill('#search','updated example')
   assert p.locator('article:visible').count()==1
   p.click('.peek:visible')
   p.wait_for_selector('#projectPeek[open]')
  print('Live update passed',path)
 for path in ['admin','admin/','admin/login.html','admin/login']:
  p.goto(pages+path)
  p.wait_for_url(api+'admin/',timeout=5000)
  p.wait_for_load_state("networkidle")
  print('Admin redirect passed',path)
 assert not errors,errors

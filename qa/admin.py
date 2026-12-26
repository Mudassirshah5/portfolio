from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json
origin='https://127.0.0.1:3043'
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(ignore_https_errors=True,viewport=dict(width=1440,height=950))
 p.set_default_timeout(10000)
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 p.on("dialog",lambda d:d.accept())
 p.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
 p.goto(origin+'/admin/')
 click=p.click
 def login():
  p.fill('#login [name=email]','editor@example.invalid')
  p.fill('#login [name=password]',Path(sys.argv[1]+'/password').read_text().strip())
  click('#login button[type=submit]')
  p.wait_for_selector('main:visible')
 def view(key):
  if p.is_visible('#jump'):p.select_option('#jump',key)
  else:click('[data-view='+key+']')
 def save(btn):
  if btn in ['publish','unpublish','remove','discard']:click('[data-step="2"]')
  with p.expect_response('**/manage/save') as res: click('#'+btn)
  assert res.value.ok,res.value.status
  p.wait_for_selector('main:not([inert])')
 def data():return p.request.get(origin+'/manage/data').json()
 def live():return p.request.get(origin+'/api/snapshot').json()
 login()
 p.wait_for_timeout(350)
 p.screenshot(path=sys.argv[1]+'/dashboard.png')
 click('#check');p.wait_for_selector('#release:text("Current revision")')
 for width in [320,360,375,390,412,768,1024,1366,1440,1920,2560]:
  p.set_viewport_size(dict(width=width,height=900))
  for key in p.locator('[data-view]').evaluate_all('bs=>bs.map(b=>b.dataset.view)'):
   view(key)
   assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),(width,key)
  click('#switch')
  print(width,'dashboard passed',flush=True)
 p.set_viewport_size(dict(width=1366,height=768))
 view("dashboard")
 for action in ["projects","blogs"]:
  click('[data-quick="'+action+'"]')
  assert p.locator('#heading').inner_text()==('New project' if action=='projects' else 'New article')
  p.fill('#find','nothing-matching-zz')
  assert 'No matching' in p.locator('#empty').inner_text()
  view("dashboard")
 view("projects")
 p.fill("#find","  loyalty    SQL ")
 assert p.locator("#list button:visible").count()==1
 p.press("#find","Enter")
 assert "velocity" in p.input_value("#inputs [name=title]").lower()
 view("library")
 p.context.grant_permissions(['clipboard-read','clipboard-write'])
 p.locator('.media-grid button').first.click()
 p.wait_for_selector('#message:text("Copied")')
 assert p.evaluate('navigator.clipboard.readText()')
 view("analytics");p.set_input_files("#csv",dict(name="Dates.csv",mimeType="text/csv",buffer=b"Date,Clicks,Impressions\n2026-01-01,7,24"));p.wait_for_selector('#report:text("7 Google")')
 view('profile')
 p.fill('[name=whatsapp]','bad')
 assert not p.evaluate('document.querySelector("#editor").checkValidity()')
 view('profile')
 original=live()
 p.fill('[name=intro]','Private sample')
 save('draft')
 assert live()==original
 save('discard')
 view('cv')
 with p.expect_response('**/manage/upload/document') as up:p.set_input_files('#inputs input[type=file]',sys.argv[2])
 assert up.value.ok
 p.wait_for_selector('main:not([inert])')
 assert live()==original
 view('projects')
 before=data()
 old=live()
 name='Local draft only'
 p.fill('#inputs [name=title]',name)

 assert p.input_value('[name=image]')
 p.get_by_text('Remove file',exact=True).first.click()
 assert not p.input_value('[name=image]')
 click('#preview')
 p.frame_locator('iframe').locator('h1').wait_for()
 assert name in p.frame_locator('iframe').locator('h1').inner_text()
 assert p.frame_locator('iframe').locator('body').evaluate('b=>getComputedStyle(b).fontFamily.includes("DM")')
 click('#device');assert p.locator('iframe').bounding_box()['width']<=390;click('#device');click('#close')
 save('draft')
 assert name in str(data()) and old==live()
 save('discard')
 assert name not in str(data())
 view('settings');click('#settings details:first-child summary')
 with p.expect_download() as download:click('#export')
 backup=download.value.path()
 assert json.loads(backup.read_text())==data()['data']
 for key in ['achievements','skills','education','experience','internships','blogs','certifications','projects']:
  view(key);click('#add')
  p.fill('#inputs [name='+('name' if key=='skills' else 'title')+']','Local Test '+key)
  if key=='blogs':p.fill('[name=content]','Local article')
  if key=='projects':
   for field,src in [('image','public/assets/images/profile.jpeg'),('proof_url',sys.argv[2])]:
    with p.expect_response('**/manage/upload/*') as resp:p.locator('#inputs input[type=file]').nth(0 if field=='image' else 2).set_input_files(src)
    assert resp.value.ok,resp.value.status
    assert p.request.get(resp.value.json()['url']).ok
  save('draft')
  assert 'Local Test' not in str(live())
  save('publish')
  assert 'Local Test' in str(live())
  save('unpublish')
  assert 'Local Test' not in str(live())
  save('remove')
  assert 'Local Test' not in str(data())
  print(key,'CRUD passed',flush=True)
 view('settings');click('#recover');p.wait_for_selector('#message:text("Loaded")')
 save('restore')
 assert 'Local Test' in str(data())
 p.set_input_files('#import',backup)
 p.wait_for_selector('#message:text("Loaded")')
 save('restore')
 assert before['data']==data()['data']
 click('#logout')
 p.wait_for_selector('#login:visible')
 assert p.request.get(origin+'/manage/data').status==401
 assert not errors,errors
 print('preview, drafts, uploads, export, recovery, restore and logout passed')

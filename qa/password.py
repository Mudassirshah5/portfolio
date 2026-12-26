from playwright.sync_api import sync_playwright
import secrets,sys,subprocess
origin=sys.argv[1] if len(sys.argv)>1 else 'https://127.0.0.1:3043'
with sync_playwright() as w:
 b=w.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox"])
 p=b.new_page(ignore_https_errors=origin.startswith("https://127."))
 p.set_default_timeout(10000)
 errors=[]
 p.on("pageerror",lambda err:errors.append(str(err)))
 p.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+'/') and r.request.method=='GET' else r.abort())
 p.goto(origin+'/admin/')
 value=secrets.token_urlsafe(23)
 for width in [320,390,768,1366]:
  p.set_viewport_size(dict(width=width,height=780))
  p.fill('#login-password',value)
  for mode in ['text','password']:
   p.click('#reveal-password')
   assert p.get_attribute('#login-password','type')==mode
   assert p.input_value('#login-password')==value
  assert p.evaluate("innerWidth>=document.documentElement.scrollWidth")
 p.click('.reset-link')
 p.fill('#login-password',value)
 p.fill('#repeat',value)
 p.click('#login [type=submit]')
 p.wait_for_selector('#hash:visible')
 h=p.input_value('#hash')
 assert len(h)==60
 subprocess.run(['node','-e','let [v,h]=JSON.parse(require("fs").readFileSync(0));if(!require("bcryptjs").compareSync(v,h))process.exit(1)'],input=__import__('json').dumps([value,h]).encode(),check=True)
 assert not errors,errors
 print('Eye toggle at four widths and browser-only password hash verified')

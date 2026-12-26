"""Audit sign-in and each editor view against a disposable local instance."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(ignore_https_errors=True)
 base="https://127.0.0.1:3043/"
 p.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
 p.goto(base+'admin/')
 p.evaluate(Path(sys.argv[2]).read_text())
 problems={}
 def audit(key):
  for dark in (True,False):
   p.evaluate("dark=>document.documentElement.classList.toggle('dark',dark)",dark)
   p.wait_for_timeout(260)
   for issue in p.evaluate("async()=> (await axe.run()).violations.map(x=>[x.id,x.nodes[0].target,x.nodes[0].failureSummary])"):
    problems.setdefault(issue[0]+str(issue[1])+str(dark),(key,issue[2]))
 audit('login')
 p.fill('#login [name=email]','editor@example.invalid')
 p.fill('#login [name=password]',Path(sys.argv[1]+'/password').read_text().strip())
 p.click('#login button[type=submit]')
 p.wait_for_selector('main:visible')
 views=p.locator('[data-view]').evaluate_all('bs=>bs.map(b=>b.dataset.view)')
 for key in views:
  if not p.is_visible('[data-view='+key+']'):p.click('#sections details details summary')
  p.click('[data-view='+key+']')
  audit(key)
 print('Axe tests',len(views)+1,'views in both themes',problems)
 assert not problems

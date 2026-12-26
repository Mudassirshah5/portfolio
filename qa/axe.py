from playwright.sync_api import sync_playwright
import sys
from pathlib import Path
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 p.route('https://**/*',lambda r:r.abort())
 errors={}
 for f in sorted(Path('dist').glob('*.html')):
  p.goto('http://127.0.0.1:3042/'+f.name)
  p.add_script_tag(path=sys.argv[1])
  for mode in ['light','dark']:
   p.emulate_media(color_scheme=mode,reduced_motion="reduce")
   p.evaluate("document.documentElement.classList.toggle('dark',"+str(mode=='dark').lower()+")")
   for result in p.evaluate('async()=> (await axe.run()).violations.map(x=>[x.id,x.nodes[0].html.slice(0,110),x.nodes[0].failureSummary])'):
    errors.setdefault(result[0],(f.name,mode,result[1:]))
 print('axe findings',errors)
 assert not errors

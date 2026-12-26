from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for reduced in [False,True]:
  p=b.new_page(viewport={'width':360,'height':800},reduced_motion='reduce' if reduced else 'no-preference')
  p.add_init_script("window.started=[];document.addEventListener('animationstart',e=>started.push(e.animationName))")
  p.goto('http://127.0.0.1:3042/')
  p.click('#menu');p.keyboard.press('Escape')
  p.evaluate("window.scrollTo({top:900,behavior:'instant'})")
  p.wait_for_timeout(600)
  assert ('frameIn' in p.evaluate('started'))!=reduced
  assert ('floatIn' in p.evaluate('started'))!=reduced
  p.goto('http://127.0.0.1:3042/projects.html')
  p.locator('[data-filter]').nth(1).click()
  p.wait_for_timeout(300)
  assert bool(p.evaluate('started.length'))!=reduced
  print('motion passed, reduced',reduced)

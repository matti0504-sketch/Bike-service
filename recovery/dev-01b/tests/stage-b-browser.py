import json, os, pathlib, threading, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]/'stage-b'
fixture=json.loads((root/'przykladowy-garaz.json').read_text())
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root/'public')))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
  for width in [390,320]:
   ctx=browser.new_context(viewport={'width':width,'height':844},locale='pl-PL',timezone_id='Europe/Warsaw',service_workers='block')
   ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith(url) else route.abort())
   ctx.add_init_script('localStorage.setItem("bikeservice_public_v1", '+json.dumps(json.dumps(fixture,ensure_ascii=False))+');')
   p=ctx.new_page();errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.goto(url,wait_until='domcontentloaded');p.wait_for_function("document.body.dataset.serviceCore === 'ready'",timeout=15000)
   assert p.get_by_text('Ridge Enduro',exact=False).count()>0
   p.locator('[data-view="service"]').click();p.wait_for_timeout(300)
   print('WIDTH',width,'visible text',p.locator('body').inner_text()[:1000].replace('\n',' | '))
   print('buttons',p.get_by_role('button').all_text_contents()[:55]);print('pageerrors',errs)
   assert not errs,errs
   ctx.close()
  browser.close()
finally: server.shutdown()

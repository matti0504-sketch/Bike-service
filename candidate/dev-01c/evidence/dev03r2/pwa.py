"""Non-installing PWA smoke, Chromium reads the built manifest and decodes icons."""
import os, json, threading
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args):super().__init__(*args,directory=os.environ['CR_BUILD'])
    def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),
        args=['--no-proxy-server','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
    page=browser.new_page()
    page.goto(url)
    cdp=page.context.new_cdp_session(page)
    cdp.send('Page.enable')
    result=cdp.send('Page.getAppManifest')
    print(browser.version,result['url'].split('/')[-1],result['errors'])
    assert result['url']==url+'manifest.webmanifest' and not result['errors']
    manifest=json.loads(result['data'])
    assert manifest['display']=='standalone' and manifest['scope']==manifest['start_url']=='./'
    for icon in manifest['icons']:
        size=page.evaluate("""async src=>{const i=new Image();i.src=src;await i.decode();return i.naturalWidth+'x'+i.naturalHeight}""",icon['src'])
        assert size==icon['sizes']
        print(icon['src'],size,icon['purpose'])
    assert len(manifest['icons'])==3
    print('PASS local manifest, scope, standalone declaration, 3 icons. No installation.')
    browser.close()
server.shutdown()

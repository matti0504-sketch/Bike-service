"""QA-03-04. Isolated localhost and synthetic data only."""
import os, threading
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from cr_browser import App,launch,sync_playwright
from d1_browser import sample,correct,edit,offer,hours

class Loss(App):
    def route(self,r):
        if 'catalogue-release.mjs?check=' in r.request.url:
            self.failed=True
            return r.abort('internetdisconnected')
        super().route(r)

site=Path(os.environ['CR_BUILD'])
class Host(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def __init__(self,*args):super().__init__(*args,directory=str(site))
    def do_GET(self):
        if self.path not in ['/test','/stale.js']:return super().do_GET()
        self.send_response(200)
        self.send_header('Content-type','text/html' if self.path=='/test' else 'text/javascript')
        self.end_headers()
        if self.path=='/test':return self.wfile.write(b'<title>QA-03-04</title>')
        self.wfile.write(b"""
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{
 if(e.request.url.includes('catalogue-release.mjs?check=')){
   e.respondWith(new Response("""+repr((site/'service-core/catalogue-release.mjs').read_text()).encode()+b""",{headers:{'Content-Type':'text/javascript'}}))
 }
});
""")

with sync_playwright() as pw:
    browser=launch(pw)
    app=Loss(browser,data=sample())
    app.migrate()
    correct(app)
    p=app.p
    assert not p.evaluate('navigator.onLine')
    edit(p)
    before=app.w2()
    p.click(offer)
    p.click('.dialogAccept')
    p.wait_for_function('()=>!document.body.inert')
    assert app.failed and app.w2()==before
    hours(app,200)
    assert p.get_attribute('body','data-storage')=='w2'
    p.click('#closeBikeModal')
    edit(p)
    p.select_option('#brand_fork','FOX')
    p.select_option('#family_fork','36')
    p.fill('#detail_fork','Unknown Gen 99')
    n=app.rev()
    p.click('#bikeModalForm [type=submit]')
    app.changed(n)
    fork=app.w1()['bikes']['a']['equipment']['fork']
    assert fork['model']=='FOX 36 Unknown Gen 99' and 'catalogModel' not in fork and 'year' not in fork
    hours(app,200)
    print('QA-03-01/04 PASS offline failed marker, W2 unchanged, subsequent offline edit works without false ID')
    app.close()
    browser.close()

    server=ThreadingHTTPServer(('127.0.0.1',0),Host)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),
        args=['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
    ctx=browser.new_context()
    p=ctx.new_page()
    p.goto('http://127.0.0.1:%s/test'%server.server_port)
    assert p.evaluate("""async()=>{
      const db=await import('/service-core/catalogue.mjs');
      const change={planId:'cfg-fork-full',component:{model:'FOX 36 2024',year:2024,type:'Amortyzowany'},
        rule:{hours:125,days:null,months:null}};
      change.catalogue=db.binding(change.planId,change.component,change.rule,'guest');
      window.checkMarker=()=>db.currentBinding(change,'guest');
      return checkMarker();
    }""")
    print('QA-03-04 PASS real local HTTP marker, no worker')
    p.evaluate("navigator.serviceWorker.register('/stale.js').then(()=>navigator.serviceWorker.ready).then(()=>true)")
    p.wait_for_function('!!navigator.serviceWorker.controller')
    ctx.set_offline(True)
    assert p.evaluate("""async()=> (await import('/service-core/catalogue-release.mjs?check=stale')).release===
      (await import('/service-core/catalogue-release.mjs')).release""")
    assert not p.evaluate('checkMarker()')
    print('QA-03-04 PASS real controlling worker served cached matching marker offline, acceptance refused')
    browser.close()
    server.shutdown()

"""Actual service worker, static loopback origin, synthetic guest, fault-injected HTTP."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os,json,threading,hashlib,time
from pathlib import Path
from cr_browser import App,sync_playwright
from d1_browser import sample,edit,offer,hours

site=Path(os.environ['CR_BUILD'])
worker=(site/'service-notice-worker.js').read_text()
legacy=worker[:worker.index('// Local catalogue only.')]+worker[worker.index("self.addEventListener('install'"):]
legacy=legacy[:legacy.index("  if(type==='catalogue-network-v1')")]+legacy[legacy.index('  const job = enqueue'):]
assert hashlib.sha256(legacy.encode()).hexdigest()=='3475712724fc91083fbb7b74b2dff79f36de10015635b1bb43beed053ceba8cd'
marker=(site/'service-core/catalogue-release.mjs').read_text()
start=threading.Event()
resume=threading.Event()
requests=[]
class Host(SimpleHTTPRequestHandler):
    def __init__(self,*args):super().__init__(*args,directory=str(site))
    def log_message(self,*a):pass
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
    def do_GET(self):
        if self.path=='/boot':body='<title>QA06</title>'
        elif self.path=='/service-notice-worker.js':body=server.worker
        elif self.path.startswith('/service-core/catalogue-release.mjs?check='):
            mode=server.mode
            requests.append((self.path,mode))
            assert not self.headers.get('Cookie') and not self.headers.get('Referer')
            start.set()
            if mode=='update':resume.wait(7)
            if mode=='timeout':time.sleep(6)
            if mode=='down':return self.send_error(503)
            if mode=='drop':self.close_connection=True;return
            body=marker.replace("='1-","='0-") if mode=='old' else marker
        else:return super().do_GET()
        self.send_response(200)
        self.send_header('Content-type','text/html' if self.path=='/boot' else 'text/javascript')
        if server.mode=='cached' and '?check=' in self.path:self.send_header('Age','60')
        self.end_headers()
        try:self.wfile.write(body.encode())
        except (BrokenPipeError,ConnectionResetError):pass

server=ThreadingHTTPServer(('127.0.0.1',0),Host)
server.worker=legacy
server.mode='ok'
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
def update(body):
    server.worker=body
    manager.evaluate("""async()=>{
      const sw=navigator.serviceWorker,old=sw.controller;
      const changed=new Promise(resolve=>sw.addEventListener('controllerchange',()=>resolve(true),{once:true}));
      await (await sw.ready).update();
      await changed;
      if(old===sw.controller) throw Error('same controller');
    }""")
    p.wait_for_function("()=>navigator.serviceWorker.controller.state==='activated'")

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),
        args=['--no-proxy-server','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
    print(browser.version)
    ctx=browser.new_context(timezone_id='Europe/Warsaw',viewport={'width':390,'height':844})
    app=App.__new__(App)
    app.errors=[]
    p=app.p=ctx.new_page()
    p.set_default_timeout(15000)
    p.on('pageerror',lambda e:app.errors.append(str(e)))
    p.goto(url+'boot')
    manager=ctx.new_page()
    manager.goto(url+"boot")
    p.bring_to_front()
    p.evaluate("async()=>{await navigator.serviceWorker.register('/service-notice-worker.js');await navigator.serviceWorker.ready}")
    p.wait_for_function("()=>navigator.serviceWorker.controller?.state==='activated'")
    seed=sample()
    seed['bikes']['a']['equipment']['fork'].update(model='FOX 36 2024',year=2024)
    p.evaluate("x=>{localStorage.bikeservice_public_v1=x;localStorage.bikeservice_language_v1='pl'}",json.dumps(seed))
    # Emulate offline OS signal on page only. Loopback server remains reachable.
    cdp=ctx.new_cdp_session(p)
    cdp.send('Network.enable')
    cdp.send('Network.overrideNetworkState',dict(offline=True,latency=0,downloadThroughput=-1,uploadThroughput=-1))
    p.goto(url)
    assert p.evaluate('!navigator.onLine && !!navigator.serviceWorker.controller')
    app.ready('w1')
    app.migrate()
    edit(p)
    before=app.w2()
    def attempt(mode,ok=False):
        server.mode=mode
        start.clear()
        count=len(requests)
        p.click(offer)
        now=time.monotonic()
        p.click('.dialogAccept')
        if mode=='update':
            assert start.wait(3)
            update(worker+'\n// update test\n')
            resume.set()
        p.wait_for_function('()=>!document.body.inert')
        if ok:
            app.changed(before['revision'])
            hours(app,125)
        else:
            assert app.w2()==before,mode
            hours(app,200)
        if mode=='legacy':assert count==len(requests)
        else:assert count<len(requests),mode
        if mode=='timeout':assert time.monotonic()-now>=3.9
        print('QA06',mode,'accepted' if ok else 'refused W1/W2 unchanged','PASS')
    attempt('legacy')
    update(worker)
    for mode in ['old','cached','down','drop','timeout','update']:attempt(mode)
    p.click('#closeBikeModal')
    edit(p)
    before=app.w2()
    attempt('ok',True)
    p.reload()
    app.ready()
    hours(app,125)
    assert not app.errors,app.errors
    assert len(set(q for q,_ in requests))==len(requests)
    print('QA06 PASS reconnect, regenerated offer, controller active, W2 persisted after reload')
    browser.close()
server.shutdown()

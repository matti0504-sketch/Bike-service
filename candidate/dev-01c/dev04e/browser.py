"""Loopback, controlled page + actual worker and IndexedDB. Synthetic scheduling only."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(os.environ['CR_BUILD'])
class Host(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self):
        if self.path not in ['/','/reminder-plan.js','/service-notices.js','/service-notice-worker.js']:
            return self.send_error(404)
        self.send_response(200)
        self.send_header('Content-Type','text/html' if self.path=='/' else 'text/javascript')
        self.end_headers()
        self.wfile.write(b'<title>Local test</title><script src="/service-notices.js"></script>' if self.path=='/' else (root/self.path[1:]).read_bytes())

server=ThreadingHTTPServer(('127.0.0.1',0),Host)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),
        args=['--no-proxy-server','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
    ctx=browser.new_context(permissions=['notifications'])
    p=ctx.new_page()
    p.goto(url)
    p.evaluate("async()=>{await navigator.serviceWorker.register('/service-notice-worker.js');await navigator.serviceWorker.ready}")
    p.wait_for_function("()=>navigator.serviceWorker.controller?.state==='activated'")
    ev=ctx.service_workers[0].evaluate
    harness="""async()=>{
      globalThis.writes=[];globalThis.egress=0;
      self.fetch=async()=>{egress++;throw Error('offline')};
      self.registration.showNotification=async()=>{throw Error('unexpected display')};
      const subscription={endpoint:'https://synthetic.invalid/device'};
      self.bsLocalScheduler={url:'https://scheduler.invalid/schedule',
        getSubscription:async()=>subscription,subscribe:async()=>subscription,
        send:async(_,x)=>{if(self.down)throw Error('offline');writes.push(JSON.parse(x.body).due);return {ok:true}}};
    }"""
    ordered=os.getenv('R2_TEST')=='1'
    def install(first):
        adapter=(Path(__file__).parent.parent/'dev04er2/adapter.mjs').read_text().replace('export ','')
        ev("async first=>{"+adapter+"""
          if(first)await begin(store);
          const d=await store('device');
          const owner=JSON.stringify([d.id,'guest',1,'g']);
          const key=JSON.stringify([owner,2,d.endpoint,4102444800000]);
          self.revisions=[];
          self.bsLocalScheduler.send=ordered(store,async(_,options)=>{
            const b=JSON.parse(options.body);
            revisions.push(b.revision);
            if(self.down)throw Error('offline');
            writes.push(b.due);
            const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(
              JSON.stringify([2,b.id,b.op,b.epoch,b.revision,b.previous??null,b.endpoint,b.due])));
            const hash=btoa(String.fromCharCode(...new Uint8Array(bytes))).slice(0,-1).replaceAll('+','-').replaceAll('/','_');
            return Response.json({result:'applied',epoch:b.epoch,revision:b.revision,op_hash:hash});
          },first?{key,state:{epoch:0,op_hash:null}}:null);
        }""",first)
    ev(harness)
    client="""()=>{
      window.bsPushConfig={url:'https://scheduler.invalid/schedule',publicKey:'AA',localSchedule:true};
      window.sendPlan=(sequence,at)=>bsServiceNotices.core({schema:2,engine:1,profile:'guest',epoch:1,
        generation:'g',sequence,revision:sequence,enabled:true,background:false,phases:['w','d','o'],
        items:[{bike:'b',service:'s',cycle:'c',allowed:[false,true,true],timeline:[{at:1,phase:0},{at,phase:2}]}]},()=>true,true);
    }"""
    p.evaluate(client)
    a,b,c=4102444800000,4102531200000,4102617600000
    assert not p.evaluate('at=>sendPlan(1,at)',a)
    assert p.evaluate("bsServiceNotices.pairCore('synthetic')")
    assert ev('writes')==[a]
    if ordered:
        install(True)
        assert p.evaluate('at=>sendPlan(2,at)',a)
        assert ev('revisions')==[1]
    ev('self.down=true')
    assert not p.evaluate('at=>sendPlan(3,at)' if ordered else 'at=>sendPlan(2,at)',b)
    assert not p.evaluate('at=>sendPlan(4,at)' if ordered else 'at=>sendPlan(3,at)',c)
    assert ev("async()=> (await store('localVersion')).pending && !(await store('snapshot')).enabled")
    other=ctx.new_page()
    other.goto(url)
    other.evaluate(client)
    assert not other.evaluate('at=>sendPlan(2,at)',b)
    assert ev("async()=> (await store('localVersion')).sequence==="+str(4 if ordered else 3)+" && !egress")
    cdp=ctx.new_cdp_session(p)
    versions=[]
    cdp.on('ServiceWorker.workerVersionUpdated',lambda m:versions.extend(m['versions']))
    cdp.send('ServiceWorker.enable')
    p.wait_for_timeout(300)
    cdp.send('ServiceWorker.stopWorker',dict(versionId=versions[-1]['versionId']))
    for _ in range(60):
        p.wait_for_timeout(100)
        if any(v['runningStatus']=='stopped' for v in versions):break
    else:raise AssertionError('no stop confirmation')
    cdp.send('ServiceWorker.startWorker',dict(scopeURL=url))
    for _ in range(60):
        p.wait_for_timeout(100)
        if ctx.service_workers and versions[-1]['runningStatus']=='running':break
    print('CDP', [v['runningStatus'] for v in versions][-8:])
    ev=ctx.service_workers[-1].evaluate
    ev(harness)
    assert ev("async()=> (await store('localVersion')).pending && (await store('localVersion')).sequence==="+str(4 if ordered else 3))
    if ordered:
        install(False)
        assert ev("async()=> (await store('r2')).body.revision===3 && !(await store('r2')).confirmed")
    assert not other.evaluate("bsServiceNotices.retry()")
    print('R08/R09 actual worker stopped, restarted, pending sequence persisted, stale tab refused')
    assert p.evaluate("bsServiceNotices.retry()")
    assert ev('writes')==[c]
    p.evaluate("localStorage['bikeservice_recovery_hold:guest']='1'")
    assert not p.evaluate('at=>sendPlan(5,at)' if ordered else 'at=>sendPlan(4,at)',b)
    if ordered:
        assert ev("async()=> (await store('r2')).confirmed && revisions.join()==='3'")
        print('R2-13/14 real IDB reservation 3 reused once after restart with synthetic ACK')
    assert ev("async()=>!(await store('localVersion')).projection && !egress")
    assert ev('writes')==[c]
    print(browser.version,'SW + IDB: pair, two offline updates, latest retry, hold suppression, no fetch PASS')
    browser.close()
server.shutdown()

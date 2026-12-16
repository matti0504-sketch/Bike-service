"""Run from candidate/dev-01c with CR_BUILD, RB_BUILD pointing at extracted builds."""
import os, json, sys, tempfile, threading, hashlib
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
sys.path.insert(0,str(Path.cwd()/'tests'))
import cr_browser as cr
from local_history_browser import ride,service

current,rb=[Path(os.environ[k]).resolve() for k in ('CR_BUILD','RB_BUILD')]
base=current
class Handler(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        self.directory=str(base)
        return super().translate_path(path)
    def do_GET(self):
        if self.path=='/boot':
            self.send_response(200)
            self.send_header('Content-Type','text/html')
            self.end_headers()
            self.wfile.write(b'<title>Bootstrap</title>')
        else:super().do_GET()
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
    def log_message(self,*a):pass

def tree(path):
    return {f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in path.iterdir()}
def passed(n,info):
    print(f'RB{n:02} PASS',info,flush=True)
original=tree(cr.legacy)
manifest=json.loads((rb/'compatibility.json').read_text())
assert manifest['id']=='138.0-RB1' and manifest['schemas']==[1] and manifest['historical']==False
passed(1,manifest['id'])
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
cr.origin='http://127.0.0.1:%d/'%server.server_port
sw='navigator.serviceWorker'
outbound=[]
def launch():
    ctx=pw.chromium.launch_persistent_context(profile,executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),
        timezone_id='Europe/Warsaw',args=['--no-proxy-server','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
    ctx.on('request',lambda r:outbound.append((r.method,r.resource_type,r.url.split('/')[2])) if r.url.startswith(('http:','https:')) and
           (r.method!='GET' or not r.url.startswith(cr.origin)) else None)
    ctx.set_default_timeout(25000)
    return ctx
def page():
    p=ctx.new_page()
    p.on('pageerror',lambda e:print('JS error',e.name,str(e)[:100]))
    return p
def gate(path='',target=None):
    g=page()
    g.goto(cr.origin+path)
    g.click('button')
    if target:
        g.wait_for_function('()=>document.querySelector("output")?.value')
        assert g.inner_text('output').startswith(target),g.inner_text('output')
    return g
def resume():
    global base
    base=current
    g=gate('return.html','CR ready')
    assert g.evaluate("async()=>!!await controlled(CR)")
    g.close()
def candidate(state):
    a=cr.App.__new__(cr.App)
    a.ctx,a.p,a.base,a.errors=ctx,page(),current,[]
    ctx.set_offline(True)
    ctx.route('**/*',a.route)
    a.p.goto(cr.origin)
    a.ready(state)
    return a
def online():
    global base
    ctx.unroute('**/*')
    ctx.set_offline(False)
    base=rb
def activate(g):
    g.click('button')
    live(g)
def live(g):
    g.wait_for_url(cr.origin+'rollback.html')
    g.wait_for_selector('body[data-rb=live]')
    assert g.evaluate('async()=>!!await controlled(RB) && document.body.dataset.receipt==="1"')
def direct(g,extra):
    return g.evaluate("""async x=>ask(navigator.serviceWorker.controller,'rb-w1',{
        engine:RB,schema:1,profile:'guest',epoch:(await record('current')).epoch,
        revision:10,enabled:false,background:false,items:[],...x})""",extra)
def data(g):
    return g.evaluate("""async()=>{
      const db=await database('bikeservice_cr_w2:guest')
      const tx=db.transaction('local'), s=tx.objectStore('local'), keys=s.getAllKeys(), values=s.getAll()
      await new Promise(resolve=>tx.oncomplete=resolve)
      db.close()
      return digestRB(Object.fromEntries(keys.result.map((k,i)=>[k,values.result[i]])))
    }""")
def copy_hash(g):
    return g.evaluate("async()=>digestRB((await record((await record('current')).backup.key)).records)")
with tempfile.TemporaryDirectory() as profile, cr.sync_playwright() as pw:
    ctx=launch()
    base=cr.legacy
    old=page()
    old.goto(cr.origin+'boot')
    print(old.evaluate('navigator.userAgent'))
    old.evaluate("async()=>{await navigator.serviceWorker.register('/service-notice-worker.js');await navigator.serviceWorker.ready}")
    old.reload()
    old.wait_for_function('()=>!!navigator.serviceWorker.controller')
    base=rb
    stop=gate('','STOP')
    assert stop.evaluate("async()=>!(await record('current')) && !localStorage.bs_rb1")
    passed(10,'historical controller, no grant')
    old.close()
    stop.close()
    resume()
    seed=page()
    seed.goto(cr.origin+'return.html')
    seed.evaluate("""d=>{
      localStorage.bikeservice_language_v1='pl'
      localStorage.bikeservice_regional_v1='{"currency":"PLN","distance":"km"}'
      localStorage.bikeservice_public_v1=JSON.stringify(d)
      localStorage['bikeservice_recovery_hold:guest']='1'
    }""",cr.garage)
    seed.close()
    app=candidate('w1')
    app.migrate()
    service(app)
    prior=app.w2()
    w1=app.w1()
    online()
    g=gate('','waiting')
    assert g.evaluate("""async()=>{const r=await navigator.serviceWorker.getRegistration()
      return r.waiting.state==='installed' && r.active===navigator.serviceWorker.controller &&
        await ask(r.active,'notice-version')===CR && await ask(r.waiting,'notice-version')===RB}""")
    app.p.wait_for_function('()=>window.bsRollbackBlocked()')
    activate(g)
    passed(9,'installed waiting -> activated, active === controller, challenge OK')
    assert g.evaluate("JSON.parse(bsProfiles.getData())")==w1
    passed(13,'W1 garage exact')
    assert data(g)==copy_hash(g)
    passed(12,'all W2 keys + values equal backup')
    assert direct(g,{})
    passed(2,'W1 disabled revision 10')
    for n,patch in [(3,dict(schema=999)),(4,dict(engine='old')),(5,dict(revision=9)),
                    (6,dict(epoch=0)),(7,dict(items=[{}])),(8,dict(profile='foreign'))]:
        assert direct(g,{'revision':11,**patch}) is False
        print('rejected',n,patch)
    for patch in [{'revision':1.5},{'extra':True},{'background':True},{'items':None},{'enabled':True},
                  {'type':'update','snapshot':{'schema':999}},{'type':'rb-bind'}]:
        assert direct(g,patch) is False
    assert g.evaluate("async()=>(await record('current')).revision") ==10
    for n in range(3,8):passed(n,'direct, high water unchanged')
    assert app.p.evaluate("""()=>new Promise(resolve=>{
      let c=new MessageChannel();c.port1.onmessage=e=>resolve(e.data.value)
      navigator.serviceWorker.controller.postMessage({type:'update',snapshot:{enabled:true}},[c.port2])})""") is False
    app.p.close()
    stale=g
    g=gate()
    live(g)
    stale.wait_for_selector('body[data-rb=blocked]')
    assert direct(stale,{}) is False
    assert stale.evaluate("()=>{try{saveRB('{}');return false}catch{return true}}")
    passed(8,'guest only and previous client rejected')
    passed(11,'stale CR and RB tabs denied')
    ride(g)
    g.wait_for_function('()=>JSON.parse(localStorage.bikeservice_public_v1).bikes.a.km===1020 && document.body.dataset.receipt==="2"')
    assert data(g)==copy_hash(g)
    before=g.evaluate('JSON.parse(bsProfiles.getData())')
    resume()
    g.wait_for_selector('body[data-rb=blocked]')
    g.close()
    stale.close()
    app=candidate('blocked')
    p=app.p
    p.click('#moreBtn')
    p.click('#crAccept')
    p.click('.dialogAccept')
    app.ready()
    assert app.w1()==before
    new=app.w2()
    a,b=[x['model']['bikes'][0] for x in [prior,new]]
    assert b['history']['revisions'][:-1]==a['history']['revisions']
    assert b['plans'][0]['anchors']==a['plans'][0]['anchors']
    assert b['projection']['reading']['counters']=={'h':'1010','km':'1020000000'}
    assert before['bikes']['a']['history'][1]['partsCost']==20
    passed(14,'M08 blocked -> explicit consent +20km, 20 PLN retained')
    passed(16,'verified candidate receiver, W2 reopened')
    online()
    p.close()
    g=gate('','waiting')
    digest=copy_hash(g)
    ctx.close()
    ctx=launch()
    g=gate()
    g.wait_for_function("()=>document.body?.dataset.rb==='live'||document.querySelector('output')?.value==='waiting'")
    if g.locator('button[data-step=activate]').count():activate(g)
    else:live(g)
    assert data(g)==digest==copy_hash(g)
    passed(15,'persistent Chromium restart after waiting')
    resume()
    g.close()
    app=candidate('w2')
    assert app.w2()==new and app.w1()==before
    passed(17,'two returns incl. restart')
    passed(19,'exact model incl. revisions, anchors, instances, counters, projection')
    online()
    assert app.p.evaluate("localStorage['bikeservice_recovery_hold:guest']==='1'")
    ctx.close()
    assert not outbound,outbound
    passed(18,'hold retained, no external requests or writes')
    assert tree(cr.legacy)==original
    passed(20,'138.0 byte hashes unchanged across test')
server.shutdown()

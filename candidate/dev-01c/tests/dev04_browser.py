"""Loopback only. Real controller and IDB, display intercepted before first snapshot."""
import os, json, threading, sys
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from cr_browser import App,sync_playwright,garage
from d1_browser import sample,correct,edit,offer,hours

site=Path(os.environ['CR_BUILD'])
class Host(SimpleHTTPRequestHandler):
    def __init__(self,*args):super().__init__(*args,directory=str(site))
    def log_message(self,*args):pass
    def do_GET(self):
        if self.path!='/boot':return super().do_GET()
        self.send_response(200)
        self.send_header('Content-Type','text/html')
        self.end_headers()
        self.wfile.write(b'<title>Local test</title>')
server=ThreadingHTTPServer(('127.0.0.1',0),Host)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
baseline='baseline' in sys.argv
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),
        args=['--no-proxy-server','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
    print(browser.version)
    ctx=browser.new_context(permissions=['notifications'],locale='pl-PL',timezone_id='Europe/Warsaw')
    outside=[]
    ctx.on('request',lambda r:outside.append(r.method) if r.url.startswith(('http:','https:')) and not r.url.startswith(url) else None)
    a=App.__new__(App)
    p=a.p=ctx.new_page()
    a.errors=[]
    p.on('pageerror',lambda e:a.errors.append(str(e)))
    p.set_default_timeout(18000)
    p.goto(url+'boot')
    p.evaluate("async()=>{await navigator.serviceWorker.register('/service-notice-worker.js');await navigator.serviceWorker.ready}")
    p.wait_for_function("()=>navigator.serviceWorker.controller?.state==='activated'")
    ev=ctx.service_workers[0].evaluate
    ev("""()=>{
      globalThis.events=[];globalThis.egress=0;globalThis.markers=0;
      const native=fetch;
      self.fetch=async (u,o)=>{
        if(new URL(u).origin===location.origin && new URL(u).pathname==='/service-core/catalogue-release.mjs'){
          markers++;return native(u,o);
        }
        egress++;throw Error('egress blocked');
      };
      self.registration.showNotification=async(_,x)=>events.push(x.data.ticket);
    }""")
    data=sample()
    data['bikes']['b']=garage['bikes']['b']
    p.evaluate("""x=>{
      localStorage.bikeservice_public_v1=x;localStorage.bikeservice_language_v1='pl';
      localStorage['bikeservice_recovery_hold:guest']='1';
    }""",json.dumps(data))
    cdp=ctx.new_cdp_session(p)
    cdp.send('Network.enable')
    cdp.send('Network.overrideNetworkState',dict(offline=True,latency=0,downloadThroughput=-1,uploadThroughput=-1))
    p.goto(url)
    a.ready('w1')
    a.migrate()
    correct(a)
    edit(p)
    a.notice()
    before=a.w2()
    count=ev('events.length')
    p.click(offer)
    p.click('.dialogCancel')
    assert before==a.w2() and ev('events.length')==count and ev('markers')==0
    hours(a,200)
    print('13 proposal cancelled: no marker, no display, W1/W2 unchanged')
    p.click(offer)
    p.click('.dialogAccept')
    a.changed(before['revision'])
    hours(a,125)
    assert ev('markers')==1 and ev('events.length')==count+1
    print('01/13 accepted local estimate 125h from 200h: one new phase after consent')
    ticket=ev('events.at(-1)')
    def target(ticket):
        return p.evaluate("""async ticket=>{
          const c=new MessageChannel();
          const reply=new Promise(r=>c.port1.onmessage=e=>r(e.data.value));
          navigator.serviceWorker.controller.postMessage({type:'target',ticket},[c.port2]);
          return reply;
        }""",ticket)
    assert target(ticket)['bike']=='a'
    resolved=p.evaluate("t=>bsServiceNotices.target(t).then(x=>x?.bike??null,()=>null)",ticket)
    print('12 worker target a, application target',resolved)
    if not baseline:
        assert resolved=='a'
        p.evaluate("t=>location.hash='reminder='+t",ticket)
        p.wait_for_selector('#guideModal.open')
        assert a.w1()['activeBike']=='a'
        p.click('#closeGuideModal')
        a.notice()
        print('12 deep link opened correct bike and service in built CSP')
        p.goto(url+'?cold#reminder='+ticket)
        p.wait_for_selector('#guideModal.open')
        print('05/12 fresh page opened service from ticket')
        ctx.clear_permissions()
        p.reload()
        a.ready()
        a.notice()
        assert p.evaluate("Notification.permission!=='granted'")
        # The DOM revision is updated before the asynchronous SW transaction.
        for _ in range(100):
            if not ev("async()=> (await store('localVersion')).enabled"):break
            p.wait_for_timeout(50)
        else:raise AssertionError('worker still enabled after revocation')
        print('15 permission revoked: disabled local version')
        ctx.grant_permissions(['notifications'])
        p.reload()
        a.ready()
        a.notice()
    # Force two bikes with the same service name through the real receiver.
    def send(seq,phase=2,generation='initial',enabled=True,epoch=90,profile='guest'):
        msg=dict(schema=2,engine=1,profile=profile,epoch=epoch,sequence=seq,revision=seq,generation=generation,
                 background=False,enabled=enabled,phases=['soon','due','late'],
                 items=[dict(bike=b,service='same',cycle=b+'-cycle',allowed=[True]*3,
                             timeline=[dict(at=1,phase=phase)]) for b in ['a','b']])
        return p.evaluate('s=>bsServiceNotices.core(s,()=>true)',msg)
    assert send(1,0)
    n=ev('events.length')
    assert send(2) and ev('events.length')==n+2
    tickets=ev('events.slice(-2)')
    assert [target(k)['bike'] for k in tickets]==['a','b']
    print('11 two isolated tickets for same service on two bikes')
    assert send(3,generation='restored')
    stale=target(tickets[1])
    print('20 stale pre-restore ticket resolved:',bool(stale))
    if not baseline:assert stale is None
    assert send(4,3,'restored',False) and ev('events.length')==n+2
    assert send(5,3,'restored',True)
    assert send(6,3,'restored',True,91,'different')
    assert not send(7,3,'restored',True,90)
    assert target(tickets[0]) is None
    print('14 old profile epoch rejected, no foreign link')
    assert not ev('egress') and not outside and p.evaluate("localStorage['bikeservice_recovery_hold:guest']==='1'")
    assert not ev("async()=> (await store('snapshot')).enabled")
    print('20 hold retained, legacy slot disabled, external requests 0')
    assert not a.errors,a.errors
    browser.close()
server.shutdown()

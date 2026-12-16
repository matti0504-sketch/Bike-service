"""Loopback only. Real worker and IDB, synthetic events and notification display."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import os, threading, json, subprocess
from pathlib import Path
from cr_browser import sync_playwright,legacy
class Site(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self):
        if self.path not in ['/','/service-notices.js','/reminder-plan.js','/service-notice-worker.js']:
            return self.send_error(404)
        self.send_response(200)
        self.send_header('Content-Type','text/html' if self.path=='/' else 'text/javascript')
        self.end_headers()
        self.wfile.write(b'<title>Local test</title>' if self.path=='/' else (server.base/self.path[1:]).read_bytes())

server=ThreadingHTTPServer(('127.0.0.1',0),Site)
server.base=Path(os.environ["CR_BUILD"])
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
    ctx=browser.new_context()
    p=ctx.new_page()
    p.goto(url)
    cdp=ctx.new_cdp_session(p)
    regs=[]
    cdp.on('ServiceWorker.workerRegistrationUpdated',lambda m:regs.extend(m['registrations']))
    cdp.send('ServiceWorker.enable')
    p.evaluate("async()=>{await navigator.serviceWorker.register('/service-notice-worker.js');await navigator.serviceWorker.ready}")
    worker=ctx.service_workers[0]
    ev=worker.evaluate
    ev("""async()=>{
      globalThis.events=[]
      self.registration.getNotifications=async()=>[]
      self.registration.showNotification=async(_,x)=>events.push(x)
      globalThis.snap=(epoch=1,profile='A',cycle='a',phase=2)=>({profile,epoch,enabled:true,background:true,
       phases:['warn','due','late'],items:[{bike:'b',service:'s',cycle,allowed:[true,true,true],counter:phase,dates:[]}]})
      await update(snap());await update(snap(1,'A','a',1));await update(snap());await update(snap(1,'A','b'))
    }""")
    assert ev('events.length')==2
    print('P05 helper phase 2,1,2 and distinct cycle => two displays')
    ev("async()=>{await update(snap(2,'B','b',0));await update(snap())}")
    assert p.evaluate("""()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=e=>r(e.data);
        navigator.serviceWorker.ready.then(w=>w.active.postMessage({type:'target',ticket:'%s'},[c.port2]))})"""%ev('events[0].data.ticket'))=={'ok':True,'value':None}
    assert ev("async()=> (await store('snapshot')).profile")== 'B' and ev('events.length')==2
    print('P06 stale A after B, old ticket null, no foreign notification')
    page2=ctx.new_page()
    page2.goto(url)
    for page,rev in [(p,2),(page2,1)]:
        snapshot=ev("({...snap(2,'B','cycle',0),revision:%s})"%rev)
        snapshot['items'][0]['dates']=[[4102444800000+rev,4102444900000,4102445000000]]
        snapshot['items'][0]['counter']=2 if rev==1 else 0
        assert page.evaluate("""snapshot=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=e=>r(e.data.ok);
            navigator.serviceWorker.ready.then(w=>w.active.postMessage({type:'update',snapshot},[c.port2]))})""",snapshot)
    page2.close()
    assert ev("async()=> (await store('snapshot')).revision")==2
    assert ev("async()=>bsReminderPlan.next((await store('snapshot')).items,Date.now())")==4102444800002
    assert ev('events.length')==2
    print('P12 same epoch 2 then 1, stored 2')
    assert ev("async()=>{await update({...snap(3,'B','mixed',0),schema:999});return (await store('snapshot')).enabled}")==False
    print('P07 unknown schema disabled')
    print('P08 simulated abort before/after display and retry',ev("""async()=>{
      const display=self.registration.showNotification
      for(const after of [false,true]){
        const s=snap(3,'B','fail'+after)
        self.registration.showNotification=async(...args)=>{if(after)await display(...args);throw Error('abort')}
        try{await show(s)}catch{}
        self.registration.showNotification=display
        await show(s);await show(s)
      }
      return [events.length-2,new Set(events.slice(2).map(x=>x.tag)).size]
    }"""))
    ev("""async()=>{
      const s=snap(3,'B','push',0);s.phases[2]='spóźniony'
      s.items[0].dates=[[1,2,3]];await store('snapshot',s)
    }""")
    print('P04 registrations',len(regs))
    reg=regs[-1]['registrationId']
    other=ctx.new_page()
    cdp=ctx.new_cdp_session(other)
    cdp.send('ServiceWorker.enable')
    p.close()
    for i in range(2):
        cdp.send('ServiceWorker.deliverPushMessage',dict(origin=url[:-1],registrationId=reg,data=''))
        other.wait_for_timeout(500)
        if i==0:ev("async()=>{const s=await store('snapshot');s.phases[2]='late';await store('snapshot',s)}")
    assert ev('events.slice(5).map(x=>x.body)')==['spóźniony']
    print('P04 closed tab repeated CDP push, latest phase once after language change')
    # Stop the real process at either side of the display callback, before the seen write.
    tab=ctx.new_page()
    tab.goto(url)
    control=ctx.new_cdp_session(tab)
    versions=[]
    control.on('ServiceWorker.workerVersionUpdated',lambda m:versions.extend(m['versions']))
    control.send('ServiceWorker.enable')
    for after in [False,True]:
        ev="""async after=>{
            const s=await store('snapshot')
            s.items[0].cycle='interrupt'+after
            await store('snapshot',s)
            await store('probe',[])
            self.registration.showNotification=async(_,x)=>{
              await store('attemptId',x.data.events[0]);await store('probe',after?[x.tag]:[]);await store('started',s.items[0].cycle)
              return new Promise(()=>{})
            }
            show(s)
            for(let i=0;i<100;i++){
              if(await store('started')===s.items[0].cycle)return true
              await new Promise(r=>setTimeout(r,20))
            }
        }"""
        assert worker.evaluate(ev,after)
        control.send('ServiceWorker.stopWorker',dict(versionId=versions[-1]['versionId']))
        control.send('ServiceWorker.startWorker',dict(scopeURL=url))
        tab.wait_for_timeout(500)
        print('P08 worker states', [v['runningStatus'] for v in versions][-6:])
        assert 'stopped' in [v['runningStatus'] for v in versions]
        worker=ctx.service_workers[-1]
        worker.evaluate("""()=>{self.registration.showNotification=async(_,x)=>{await store('retryId',x.data.events[0]);await store('probe',[...await store('probe'),x.tag])}}""")
        for _ in range(2):
            control.send('ServiceWorker.deliverPushMessage',dict(origin=url[:-1],registrationId=reg,data=''))
            tab.wait_for_timeout(500)
        tags=worker.evaluate("()=>store('probe')")
        assert len(tags)==1+int(after) and len(set(tags))==1,tags
        assert worker.evaluate("async()=> (await store('attemptId'))===(await store('retryId'))")
        print('P08 stable event id, one retry maximum')
        print('P08 CDP stop after display',after,'attempts',len(tags),'one tag')
    attempts=worker.evaluate("""async()=>{
      const s=await store('snapshot');s.items[0].cycle='repeat-interrupt'
      const deliveries=[]
      self.registration.showNotification=async(_,x)=>{deliveries.push(x.data.events[0]);throw Error('interrupt')}
      for(let i=0;i<4;i++){try{await show(s)}catch{}}
      return [deliveries.length,new Set(deliveries).size]
    }""")
    assert attempts==[2,1]
    print('P08 repeated interruption, four invocations, two displays maximum, one event')
    vectors=json.loads(subprocess.check_output(['node','--input-type=module','-e',
        "import {compressed} from './tests/notice-cases.mjs';console.log(JSON.stringify(['ANY','ALL'].map(compressed)))"]))
    result=worker.evaluate("""async vectors=>{
      const s=await store('snapshot'), now=Date.now()
      const request=[]
      self.fetch=async(_,o)=>{request.push(JSON.parse(o.body));return {ok:true}}
      self.registration.pushManager.getSubscription=async()=>({})
      await store('device',{id:'demo',endpoint:'loopback',url:'local'})
      for(const mode of ['ANY','ALL']){
        s.items=[{counter:0,mode,allowed:[false,true,true],dates:[[now+30000,now+60000,now+70000],[now+90000,now+120000,now+130000]]}]
        await reschedule(s)
      }
      s.items[0].allowed=[false,false,false];await reschedule(s)
      for(const item of vectors){
        item.timeline.forEach(step=>step.at+=now)
        s.items=[item];await reschedule(s)
      }
      s.items=[];await reschedule(s)
      return request.map(r=>[r.due===null?null:r.due-now,Object.keys(r)])
    }""",vectors)
    assert [r[0] for r in result]==[60000,120000,None]*2,result
    assert all(set(r[1])=={'id','endpoint','due','enrollment'} for r in result)
    print('P11 legacy and W2 timelines, stub due offsets ANY, ALL, cancel',result)
    # Roll back the actual script, activate it, and submit a future payload in a test profile.
    worker.evaluate("()=>store('device',null)")
    tab.add_script_tag(url=url+'service-notices.js')
    tab.evaluate('''()=>{window.msg={epoch:4,profile:'B',schema:2,engine:1,sequence:1,generation:'g',
      revision:1,background:false,enabled:false,phases:['w','d','o'],items:[{bike:'b',service:'s',cycle:'c',
      allowed:[true,true,true],timeline:[{at:1,phase:2,status:2}]}]}}''')
    assert tab.evaluate("bsServiceNotices.core(msg,()=>true)")
    assert not tab.evaluate("bsServiceNotices.core(msg,()=>true)")
    assert not tab.evaluate("bsServiceNotices.core({...msg,sequence:2,schema:999},()=>true)")
    assert worker.evaluate("async()=>!(await store('snapshot')).enabled")
    assert tab.evaluate("bsServiceNotices.core({...msg,sequence:3},()=>true)")
    print('P07 bound handshake, disabled legacy slot, stale sequence and unknown schema refused')
    assert not tab.evaluate("bsServiceNotices.core({...msg,sequence:4,items:[{}]},()=>true)")
    assert not tab.evaluate("bsServiceNotices.core({...msg,sequence:5,engine:99},()=>true)")
    assert tab.evaluate("bsServiceNotices.core({...msg,sequence:6,revision:2},()=>true)")
    assert not tab.evaluate("bsServiceNotices.core({...msg,sequence:7,revision:1},()=>true)")
    assert not tab.evaluate("bsServiceNotices.core({...msg,sequence:8,epoch:3},()=>true)")
    print('P07 P12 incompatible item, engine, revision and epoch refused')
    server.base=legacy
    tab.evaluate("""async()=>{const r=await navigator.serviceWorker.ready;await r.update()}""")
    tab.wait_for_timeout(900)
    old=ctx.service_workers[-1]
    assert old.evaluate("!update.toString().includes('schemaVersion')")
    assert not tab.evaluate("bsServiceNotices.core({...msg,sequence:4},()=>true)")
    assert old.evaluate("async()=>{const s=await store('snapshot');return !s.enabled&&!s.schema&&!s.items.length}")
    print('P07 real rollback via candidate: W1 disabled without W2 fields')
    enabled=old.evaluate("""async()=>{
      await update({epoch:8,profile:'B',enabled:true,background:false,schema:999,items:[]})
      return (await store('snapshot')).enabled
    }""")
    print('P07 after rollback to immutable 138 worker unknown payload enabled',enabled)
    browser.close()
server.shutdown()

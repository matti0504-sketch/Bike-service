"""Add local D1 behind the ADR-003 browser driver, leaving distribution files untouched."""
from pathlib import Path
import os,json,subprocess,threading
pipe=subprocess.Popen(['node',str(Path('pre3b/relay.mjs').resolve())],cwd=os.environ['MF'],
    stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
lock=threading.Lock()
def rpc(self):
    if self.path!='/pre-local' or self.headers.get('Origin')!=cr.origin[:-1]:
        return self.send_error(403)
    body=self.rfile.read(int(self.headers['Content-Length']))
    with lock:
        pipe.stdin.write(json.dumps(json.loads(body))+'\n')
        pipe.stdin.flush()
        result=json.loads(pipe.stdout.readline())
    self.send_response(result['status'])
    self.send_header('Content-Type','application/json')
    self.end_headers()
    self.wfile.write(json.dumps(result['result']).encode())
try:
    assert pipe.stdout.readline().strip()=='READY'
    driver=Path('dev04er21/browser.py').read_text()
    driver=driver.replace("src=Path('rollback/test.py').read_text()",'''src=Path('rollback/test.py').read_text().replace('class Handler(SimpleHTTPRequestHandler):','class Handler(SimpleHTTPRequestHandler):\\n    do_POST=rpc')
src=src.replace("if r.url.startswith(('http:','https:')) and","if r.url!=cr.origin+'pre-local' and r.url.startswith(('http:','https:')) and")''')
    a=driver.index('      const url=')
    b=driver.index('      self.drop=first;',a)
    driver=driver[:a]+"""
      const url='https://scheduler.invalid/schedule';
      const rpc=(body,token,seed=false)=>fetch('/pre-local',{method:'POST',
        body:JSON.stringify({body,authorization:'Bearer '+token,seed})});
      if(first){
        const device={url,id:crypto.randomUUID(),token:crypto.randomUUID()+crypto.randomUUID(),
          endpoint:'https://fcm.googleapis.com/'+crypto.randomUUID(),owner:'guest',localOnly:true};
        const intent={url,profile:'guest',epoch:1,generation:'g',sequence:1};
        const body={id:device.id,endpoint:device.endpoint,v:2,op:'rotate',epoch:1,revision:1,due:4102444800000};
        const ack=await rpc(body,device.token,true);
        if(ack.status!==200)throw Error('seed');
        await store('r2Bound',true,{device,localVersion:intent,
          r2:{owner:ownerOf(device,intent),sequence:1,body,confirmed:true}});
      }
      const d=await store('device');
      const dispatch=async(_,options)=>{
        const b=JSON.parse(options.body);
        const r=await rpc(b,options.headers.Authorization.slice(7));
        const s=await r.clone().json();
        if(b.op==='state')await store('labState',s);
        else if(self.drop)throw Error('lost ACK');
        return r;
      };
      self.pre=transition(store,dispatch);
"""+driver[b:]
    driver=driver.replace("    print('ADR003-03/04",'''    assert receiver().evaluate("async()=>{try{await enqueue(()=>pre.resume(async()=>({hold:true,intent:{}}),null));return false}catch{return (await store('r2Transition')).phase==='cancelled'}}")
    print('PRE04 workerd cancellation verified and real return remains stopped under hold')
    print('ADR003-03/04''')
    def positive():
        global ctx
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),
            args=['--no-proxy-server','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        ctx=browser.new_context()
        p=ctx.new_page()
        p.goto(cr.origin+'boot')
        p.evaluate("async()=>{await navigator.serviceWorker.register('/service-notice-worker.js');await navigator.serviceWorker.ready}")
        p.reload()
        p.wait_for_function("()=>navigator.serviceWorker.controller?.state==='activated'")
        assert p.evaluate("()=>!localStorage['bikeservice_recovery_hold:guest']")
        arm(True)
        assert receiver().evaluate("""async()=>{
          self.drop=false;
          await enqueue(()=>pre.cancel());
          const due=4102531200000, device=await store('device');
          const projection={epoch:2,revision:7,sequence:4,profile:'guest',generation:'new',enabled:true,background:true,
            items:[{cycle:'s',allowed:[true,true,true],timeline:[{at:1,phase:0},{at:due,phase:2}]}]};
          const intent={...projection,projection,url:device.url};
          const x={controller:'139.1-CR4A/2/1',profile:'guest',generation:'new',m08:true,hold:false,intent,due};
          await enqueue(()=>pre.resume(async()=>structuredClone(x),structuredClone(x)));
          const r=await store('r2');
          return r.confirmed && r.body.epoch===2 && r.body.revision===1 &&
            r.body.due===due && (await store('labState')).op_hash===r.hash && !(await store('r2Transition'));
        }""")
        print('PRE04 separate fresh Chromium SW + IDB + workerd D1 synthetic consent, no hold, rotate epoch 2 revision 1, new due checked')
        browser.close()
    driver=driver.replace("exec(compile(src,", """inject("    ctx=launch()","    positive()")
exec(compile(src,""")
    exec(compile(driver,'dev04er21/browser.py','exec'))
finally:
    pipe.stdin.close()
    assert pipe.wait(timeout=15)==0

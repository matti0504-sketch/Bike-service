"""Add probes around the unchanged ADR-002 driver. RB1 bytes and assertions stay intact."""
from pathlib import Path
src=Path('rollback/test.py').read_text()
adapter=Path('dev04er2/adapter.mjs').read_text().replace('export ','')
module=Path('dev04er21/transition.mjs').read_text().replace('export ','')
module=module.replace("import {ordered} from '../dev04er2/adapter.mjs';",'')
def receiver():
    return next(w for w in ctx.service_workers if w.url.endswith('/service-notice-worker.js'))
def arm(first):
    receiver().evaluate("""async first=>{"""+adapter+module+"""
      const url='https://scheduler.invalid/schedule';
      // Pre-existing synthetic paired state. No scheduling while recovery hold is set.
      if(first){
        const device={url,id:crypto.randomUUID(),token:crypto.randomUUID()+crypto.randomUUID(),
          endpoint:'https://synthetic.invalid/paired',owner:'guest',localOnly:true};
        const intent={url,profile:'guest',epoch:1,generation:'g',sequence:1};
        const body={id:device.id,endpoint:device.endpoint,v:2,op:'set',epoch:1,revision:1,due:4102444800000};
        await store('r2Bound',true,{device,localVersion:intent,
          r2:{owner:ownerOf(device,intent),sequence:1,body,confirmed:true}});
      }
      const d=await store('device');
      const dispatch=async(_,options)=>{
        const b=JSON.parse(options.body);
        if(b.op==='state')return Response.json(await store('labState'));
        if(b.op!=='set'||b.due!==null||b.revision!==2)throw Error('unexpected write');
        const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(
          JSON.stringify([2,b.id,b.op,b.epoch,b.revision,null,b.endpoint,null])));
        const op_hash=btoa(String.fromCharCode(...new Uint8Array(bytes))).slice(0,-1).replaceAll('+','-').replaceAll('/','_');
        const s={epoch:b.epoch,revision:b.revision,op_hash,expired:0};
        const prior=await store('labState');
        await store('labState',s);
        if(self.drop)throw Error('timeout');
        return Response.json({...s,result:prior?'replay':'applied'});
      };
      self.drop=first;
      self.bsLocalScheduler={cancelForRB:transition(store,dispatch).cancel};
      if(first)await store('labDevice',d);
    }""",first)
def check_stop():
    arm(True)
    denied=gate('','STOP')
    assert receiver().evaluate("async()=> (await store('r2Transition')).phase==='cancel' && !(await store('rollback'))")
    # Two window clients cannot schedule, pair, switch profile or retry during STOP.
    other=page()
    other.goto(cr.origin)
    for client in (denied,other):
        assert client.evaluate("""async()=>await Promise.all(['notice-local','update','pair','notice-retry'].map(
          type=>ask(navigator.serviceWorker.controller,type,{profile:'other',snapshot:{epoch:99,profile:'other'}})))""")==[False]*4
    cdp=ctx.new_cdp_session(other)
    versions=[]
    cdp.on('ServiceWorker.workerVersionUpdated',lambda m:versions.extend(m['versions']))
    cdp.send('ServiceWorker.enable')
    other.wait_for_timeout(500)
    v=next(x for x in reversed(versions) if x['scriptURL'].endswith('/service-notice-worker.js') and x['runningStatus']=='running')
    receiver().evaluate("""()=>{
      self.wakes=0;self.reads=[];
      self.addEventListener('push',()=>self.wakes++);
      const old=store;
      store=async(k,...args)=>{reads.push(k);return old(k,...args)};
    }""")
    cdp.send('ServiceWorker.deliverPushMessage',dict(origin=cr.origin[:-1],registrationId=v['registrationId'],data=''))
    other.wait_for_timeout(600)
    assert receiver().evaluate("()=>wakes===1 && reads.includes('r2Transition') && !reads.includes('localVersion')")
    cdp.send('ServiceWorker.stopWorker',dict(versionId=v['versionId']))
    for _ in range(50):
        other.wait_for_timeout(100)
        if any(x['versionId']==v['versionId'] and x['runningStatus']=='stopped' for x in versions):break
    else:raise AssertionError('stop')
    assert not other.evaluate("()=>ask(navigator.serviceWorker.controller,'notice-retry')")
    assert receiver().evaluate("async()=> (await store('r2Transition')).phase==='cancel' && !(await store('r2')).confirmed")
    print('ADR003-01 synthetic CDP wake stopped before projection, restart remains locked')
    arm(False)
    other.close()
    denied.close()
    print('ADR003-01/02 STOP after lost ACK; two tabs and foreign profile refused')
def check_return():
    arm(False)
    assert receiver().evaluate("""async()=>{
      const d=await store('device'), saved=await store('labDevice');
      const t=await store('r2Transition');
      return t.phase==='cancelled' && t.record.body.due===null && t.record.body.revision===2 &&
        d.id===saved.id && d.token===saved.token && d.endpoint===saved.endpoint &&
        !(await store('rollback')) && (await store('labState')).op_hash===t.record.hash;
    }""")
    print('ADR003-03/04 returned controller; cancellation and paired binding retained; transport still held')
def inject(marker,probe):
    global src
    assert marker in src
    src=src.replace(marker,probe+'\n'+marker,1)
inject("    g=gate('','waiting')","    check_stop()")
inject("    passed(16,","    check_return()")
inject("    passed(17,","    check_return()")
exec(compile(src,'rollback/test.py','exec'))

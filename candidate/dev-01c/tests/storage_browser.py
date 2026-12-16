"""C-R.2. Chromium, disposable persistent profile, local modules only."""
import os
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
origin = 'http://127.0.0.1:8765/'
paths = {'tests/storage_fixture.mjs', *('public/service-core/' + p.name
         for p in (root / 'public/service-core').glob('*.mjs'))}


def route(req):
    url = req.request.url
    if url == origin:
        return req.fulfill(content_type='text/html', body='<!doctype html><title>C-R.2</title>')
    if url.startswith(origin) and url[len(origin):] in paths:
        return req.fulfill(content_type='text/javascript', path=root / url[len(origin):])
    req.abort()


init = """async uid=>{
  const {localStore}=await import('/public/service-core/storage-local.mjs');
  const f=await import('/tests/storage_fixture.mjs');
  Object.assign(window,f);
  window.current=uid;
  window.store=localStore(uid,()=>window.current);
  window.owner=uid===null?'guest':'uid:'+uid;
  window.check=(ok,code='assertion')=>{if(!ok)throw Error(code)};
  window.eq=(a,b)=>check(JSON.stringify(a)===JSON.stringify(b),'unequal');
  window.reject=async(p,reason)=>{
    try {await p} catch(e) {if(!reason||e.message===reason||e.name===reason)return;throw e}
    throw Error('expected rejection');
  };
  window.raw=async(key,update)=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('bikeservice_cr_w2:'+owner);
    req.onsuccess=()=>{
      const db=req.result;
      const tx=db.transaction('local',update?'readwrite':'readonly');
      const s=tx.objectStore('local'), get=s.get(key);
      get.onsuccess=()=>{if(update)s.put(update(get.result),key)};
      tx.oncomplete=()=>{db.close();resolve(get.result)};
      tx.onabort=()=>reject(tx.error);
    };
  });
  window.fault=(method,k,abort=false)=>{
    const proto=method==='setItem'?Storage.prototype:IDBObjectStore.prototype;
    const original=proto[method];
    proto[method]=function(...args){
      if(args[method==='setItem'?0:1]!==k)return original.apply(this,args);
      proto[method]=original;
      if(!abort)throw new DOMException('injected','QuotaExceededError');
      const r=original.apply(this,args);
      r.addEventListener('success',()=>this.transaction.abort());
      return r;
    };
  };
  window.send=(id='op',cmd=change(),rev=1)=>store.commit(request(id,cmd,rev,owner));
  window.w1=()=>JSON.parse(current===null?localStorage[garageKey]:JSON.parse(localStorage[profileKey(current)]).data);
  window.count=()=>w1().bikes.a.history.filter(e=>e.id==='s-40').length;
  check(!navigator.onLine && !!indexedDB && !!navigator.locks);
}"""


def tab(ctx, uid):
    page = ctx.new_page()
    page.goto(origin)
    page.evaluate(init, uid)
    return page


def run(p, js):
    p.evaluate('async()=>{' + js + '}')


with tempfile.TemporaryDirectory(prefix='cr2-') as profile, sync_playwright() as pw:
    def launch():
        browser = pw.chromium.launch_persistent_context(
            profile, executable_path=os.getenv('CHROMIUM_PATH', '/usr/bin/chromium'),
            offline=True, service_workers='block', headless=True,
            args=['--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND'])
        browser.route('**/*', route)
        return browser

    ctx = launch()
    print('Chromium', ctx.browser.version)
    p = tab(ctx, None)
    run(p, """
      seed(null);
      const before=fixture();
      check(store.preview(zone).photos===2);
      await reject(store.migrate({...migration,confirmed:false}),'confirmZone');
      check(await store.read()===null);
      check(!await raw('migration'));
      const first=await store.migrate(migration);
      const second=await store.migrate({...migration,id:'retry'});
      eq(first,second);
      check(second.revision===1 && second.model.bikes.length===2);
      check(second.records.every(r=>r.schema===2 && r.revision===1));
      eq((await store.recovery()).migration.payload.w1,before);
      eq(localStorage[garageKey],before.data);
      eq(second.model.bikes[0].plans[0].anchors['distance-start'].counters.km,'1010000000');
      check(new Set(first.records.map(r=>r.key)).size===first.records.length);
      check(!JSON.stringify(first).includes('background'));
    """)
    ctx.close()
    ctx = launch()
    p = tab(ctx, None)
    run(p, """
      const first=await store.read();
      eq(first.model.bikes.length,2);
      eq((await store.recovery()).live,fixture());
      const next=await send('zone',{kind:'zone',timeZone:'America/New_York',confirmed:true});
      eq(next.model.bikes[0].plans[0].anchors,first.model.bikes[0].plans[0].anchors);
      check(next.model.bikes.every(b=>b.plans.every(x=>x.plan.timeZone==='America/New_York')));
      eq(localStorage[garageKey],fixture().data);
    """)
    print('PASS M01 D07: dry-run, backup, repeat, browser restart, zone revision')

    for method, key in [('add','migration'), ('add','pending'), ('put','head')]:
        uid = 'quota-' + key
        p = tab(ctx, uid)
        run(p, f"seed(current); fault('{method}','{key}');")
        run(p, """
          await reject(store.migrate(migration),'QuotaExceededError');
          check(!await raw('head') && !await raw('stamp'));
          eq(w1(),JSON.parse(fixture().data));
          check(Boolean(await raw('migration'))===(current!=='quota-migration'));
        """)
        ctx.close()
        ctx = launch()
        p = tab(ctx, uid)
        run(p, """
          const copy=await raw('migration');
          const h=await raw('pending')?await store.resume():await store.migrate(migration);
          if(copy)eq(await raw('migration'),copy);
          eq(h.revision,1);eq((await store.read()),h);
        """)
    print('PASS M02: injected quota before backup, before intent and at IDB finalization')

    for phase in ['intent','w1','committed']:
        p = tab(ctx, phase)
        run(p, """
          seed(current); await store.migrate(migration);
          if(current==='intent')fault('setItem',profileKey(current));
          if(current==='w1')fault('put','head',true);
          if(current==='committed')await send();
          else {
            await reject(send(),current==='intent'?'QuotaExceededError':'transactionAborted');
            await reject(store.read(),'recoveryRequired');
            check((await raw('head')).payload.revision===1 && (await raw('pending')));
            eq((await raw('lastGood')).payload.revision,1);
          }
          eq(count(),current==='intent'?0:1);
        """)
        ctx.close()
        ctx = launch()
        p = tab(ctx, phase)
        run(p, """
          const done=await store.resume();
          eq(done.revision,2);
          eq(done,await send());eq(done,await store.resume());
          eq(count(),1);
          eq(w1().bikes.a.history[0].partsCost,22.5);
          eq(w1().bikes.a.history[0].currency,'EUR');
          eq(done.model.bikes[0].projection.rows.filter(r=>r.original.id==='s-40').length,1);
          check(!await raw('pending'));
          await reject(send('op',change('s-40','99.00')),'operationCollision');
          eq((await store.read()).revision,2);
        """)
    print('PASS M03: restart after intent, aborted final transaction after W1, committed; replay once')

    p = tab(ctx,'tabs')
    q = tab(ctx,'tabs')
    run(p, "seed(current);await store.migrate(migration)")
    run(q, "window.old=(await store.read()).revision")
    run(p, "await send()")
    run(q, """
      await reject(send('second',change('s-41'),old),'revisionConflict');
      const latest=await store.read();
      const c=change('s-41');
      c.event.scopes[0].planRevision=latest.model.bikes[0].plans[0].plan.revision;
      c.event.order=41;
      await send('second',c,latest.revision);
      eq(w1().bikes.a.history.filter(e=>['s-40','s-41'].includes(e.id)).length,2);
    """)
    run(p, """
      const head=await store.read();
      eq(head.revision,3);
      fault('setItem',profileKey(current));
      const next=change('s-42');
      next.event.scopes[0].planRevision=3;
      await reject(send('third',next,3),'QuotaExceededError');
    """)
    run(q, """
      const profile=JSON.parse(localStorage[profileKey(current)]),g=w1();
      g.bikes.a.name='Older client edit';
      profile.data=JSON.stringify(g);
      localStorage[profileKey(current)]=JSON.stringify(profile);
    """)
    run(p, """
      await reject(store.resume(),'w1Conflict');
      const options=await store.recovery();
      eq(JSON.parse(options.live.data).bikes.a.name,'Older client edit');
      eq(JSON.parse(options.pending.payload.next.payload.w1.data).bikes.a.history[0].id,'s-42');
      eq(options.copy.payload.revision,3);
    """)
    print('PASS M04: stale tab rejected, explicit retry, older W1 and pending W2 retained')

    p = tab(ctx,'repair')
    run(p, """
      seed(current);await store.migrate(migration);await send();
      const {copy}=await store.recovery();
      const before=await store.read();
      for(const mutate of [b=>delete b.payload.records,b=>b.sha256='bad',
        b=>b.payload.profileId='guest',b=>b.payload.model.bikes[0].bikeId='foreign']){
        const bad=structuredClone(copy);mutate(bad);
        await reject(store.repair(bad));eq(before,await store.read());
      }
      const forged=structuredClone(copy);
      forged.payload.records[0].schema=99;
      const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(forged.payload)));
      forged.sha256=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
      await reject(store.repair(forged));
      await raw('head',b=>({...b,sha256:'bad'}));
      await reject(store.read(),'damagedHead');
      eq(await store.repair(copy),before);
      await raw('head',b=>({...b,payload:{...b.payload,schema:3}}));
      await reject(store.read(),'unknownSchema');
      await reject(store.repair(copy),'unknownSchema');
      eq((await raw('head')).payload.schema,3);
      eq(count(),1);
    """)
    print('PASS local repair, missing/forged/damaged/foreign copy, unknown schema preserved')

    p = tab(ctx,'alpha')
    q = tab(ctx,'beta')
    for page in [p,q]:
        run(page,"seed(current);await store.migrate(migration)")
    run(p,"await send();window.current='beta';await reject(store.read(),'profileChanged')")
    run(q,"eq(count(),0);eq((await store.read()).revision,1);await reject(store.commit(request('other',change())),'operation')")
    run(tab(ctx,None),"eq(count(),0);eq((await store.read()).model.timeZone,'America/New_York')")
    print('PASS guest, two UIDs, profile switch and identical bike IDs')

    p = tab(ctx,'custom')
    run(p, """
      seed(current);
      const initial=await store.migrate(migration);
      const before=initial.model.bikes[0];
      const rule={kind:'distance',bikeId:'a',planId:'custom',interval:'1000000',confirmed:true};
      const next=await send('km',rule);
      const item=next.model.bikes[0].plans[1];
      eq(item.plan.override.kind,'replace');eq(item.plan.mode,'ANY');
      eq(item.plan.override.conditions.map(c=>c.unit),['d','km']);
      await send('undo',{...rule,interval:'0'},2);
      const final=(await store.read()).model.bikes[0];
      eq(final.plans[1].plan.override,before.plans[1].plan.override);
      eq(final.projection,before.projection);eq(final.plans[1].anchors,before.plans[1].anchors);
      eq(w1(),JSON.parse(fixture().data));
    """)
    print('PASS U05: own days, additional km ANY, restore without changing readings')

    p = tab(ctx,'old-writer')
    run(p, """
      seed(current);await store.migrate(migration);await send();
      const profile=JSON.parse(localStorage[profileKey(current)]),g=w1();
      g.bikes.a.history.unshift({kind:'ride',id:'r-60',date:'2025-05-01',title:'Later',h:1,km:10});
      g.bikes.a.km+=10;g.bikes.a.hours+=1;
      profile.data=JSON.stringify(g);
      localStorage[profileKey(current)]=JSON.stringify(profile);
      await reject(store.read(),'w1Conflict');
      await reject(store.resume(),'w1Conflict');
      const recovery=await store.recovery();
      await reject(store.repair(recovery.copy),'w1Conflict');
      eq(w1().bikes.a.history[0].id,'r-60');
      eq(count(),1);eq(recovery.copy.payload.revision,2);
    """)
    print('PASS changed W1 protected from stale restore (module only, not M08)')

    p = tab(ctx,'cancel')
    run(p, """
      seed(current);await store.migrate(migration);
      fault('setItem',profileKey(current));
      await reject(send(),'QuotaExceededError');
      const hash=(await store.recovery()).pending.sha256;
      await reject(store.cancelPending('wrong'),'confirmIntent');
      eq((await store.cancelPending(hash)).revision,1);
      const abandoned=await store.abandoned(hash);
      eq(abandoned.next.payload.revision,2);
      eq(count(),0);
      await raw('migration',b=>({...b,sha256:'bad'}));
      eq((await store.read()).revision,1);
      await send();
      eq(count(),1);
    """)
    print('PASS explicit cancellation with archived intent, migration mirror')

    p = tab(ctx,'after-w1')
    run(p, """
      seed(current);await store.migrate(migration);
      fault('put','lastGood',true);
      await reject(send(),'transactionAborted');
      eq(count(),1);
      const hash=(await store.recovery()).pending.sha256;
      await reject(store.cancelPending(hash),'w1Conflict');
      eq((await store.resume()).revision,2);
      const rm={kind:'history',bikeId:'a',expected:1,remove:'s-40'};
      const state=await send('delete',rm,2);
      const tombstone=state.records.find(r=>r.id==='s-40');
      check(tombstone.deleted);eq(tombstone.data,{});
      eq(count(),0);
      const versions=state.model.bikes[0].history.revisions.filter(e=>e.id==='s-40');
      eq(versions.map(e=>e.revision),[1,2]);
      eq((await store.read()).model,state.model);
    """)
    print('PASS abort after head and stamp, resume, tombstone and durable revisions')

    p = tab(ctx,'locks')
    q = tab(ctx,'locks')
    run(p, """
      seed(current);await store.migrate(migration);
      window.release=null;
      window.lock=navigator.locks.request('bikeservice_cr_w2:'+owner,()=>new Promise(r=>release=r));
    """)
    p.wait_for_function('typeof release==="function"')
    for page in [p,q]:
        run(page, "window.result=send(crypto.randomUUID()).then(()=> 'done', e=>e.message)")
    run(p,'release(); await lock')
    assert sorted(page.evaluate('result') for page in [p,q]) == ['done','revisionConflict']
    run(q,'eq(count(),1);eq((await store.read()).revision,2)')
    print('PASS simultaneous two-tab commits serialized by Web Locks')

    p = tab(ctx,'real-quota')
    run(p, """
      seed(current);await store.migrate(migration);
      for(let n=262144;n>=1;n=Math.floor(n/2)){
        try {for(;;)localStorage.setItem('fill',(localStorage.fill??'')+'x'.repeat(n))}
        catch(e){check(e.name==='QuotaExceededError')}
      }
      await reject(send(),'QuotaExceededError');
      eq(count(),0);check(await raw('pending'));
      localStorage.removeItem('fill');
      await store.resume();eq(count(),1);
    """)
    print('PASS actual localStorage exhaustion and resume')
    ctx.close()

    # Chromium applies this quota only to this disposable, intercepted loopback origin.
    ctx = launch()
    p = tab(ctx,'idb-limit')
    run(p, """
      seed(current); await store.read();
      const value=JSON.parse(localStorage[profileKey(current)]),g=w1();
      const chunk=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(30000))));
      g.bikes.a.photo='data:image/png;base64,'+Array.from({length:20},chunk).join('');
      value.data=JSON.stringify(g);
      localStorage[profileKey(current)]=JSON.stringify(value);
    """)
    session = ctx.new_cdp_session(p)
    session.send('Storage.overrideQuotaForOrigin', {'origin': origin[:-1], 'quotaSize': 1024})
    run(p, """
      await reject(store.migrate(migration),'QuotaExceededError');
      check(!await raw('head') && !await raw('migration'));
      check(w1().bikes.a.photo.length>700000);
    """)
    session.send('Storage.overrideQuotaForOrigin', {'origin': origin[:-1]})
    run(p,"eq((await store.migrate(migration)).revision,1)")
    print('PASS Chromium-enforced IndexedDB quota and retry after quota reset')
    ctx.close()

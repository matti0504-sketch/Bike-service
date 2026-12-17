"""Existing D1 journals from 57adb3b and failure injection with real IndexedDB."""
from d1_browser import App,sample,site,correct,plan,hours,key,launch,sync_playwright,Path,os
from hashlib import sha256
import zipfile,tempfile
inspect="""async()=> {
  const {localStore}=await import('/service-core/storage-local.mjs');
  const db=localStore(null,()=>null);
  return (await db.read()).planReview;
}"""
def historical(browser,base,ambiguous):
    app=App(browser,data=sample())
    app.base=base
    p=app.p
    p.reload()
    app.ready('w1')
    app.migrate()
    correct(app)
    if ambiguous:
        correct(app,'RockShox','ZEB')
        correct(app)
    before=app.w2()
    assert plan(app)['plan']['conditions'][0]['interval']=='2000'
    assert next(s for s in app.w1()['bikes']['a']['services'] if s['id']==key)['hours']==125
    app.base=site
    p.reload()
    app.ready('blocked')
    review=p.evaluate(inspect)
    assert app.w2()['model']==before['model'] and app.w2()['garage']==before['garage']
    assert len(review)==1 and review[0]['planId']==key
    print('D1-R13 PASS unchanged old model and W1, revision',before['revision'])
    p.click('#moreBtn')
    assert p.is_visible('#crConflict')
    if ambiguous:
        assert review[0]['restore'] is None and not p.locator('#crPlanRepair').count()
        assert p.evaluate("!document.body.dataset.noticeRevision")
        assert p.evaluate("""async()=>{
          const {localStore}=await import('/service-core/storage-local.mjs')
          const store=localStore(null,()=>null), h=await store.read()
          try{await store.commit({id:'manual',profileId:'guest',expectedRevision:h.revision,
            change:{kind:'reconcilePlansV1',revision:h.revision,issues:h.planReview,confirmed:true}})}
          catch(e){return e.message==='planConflict'}
        }""")
        assert app.w2()['model']==before['model'] and app.w2()['garage']==before['garage']
        print('D1-R16 PASS multiple edits blocked, no automatic choice, forced repair refused')
    else:
        assert review[0]['restore']['hours']==200
        p.click('#crPlanRepair')
        p.click('.dialogCancel')
        assert app.w2()['garage']==before['garage']
        p.click('#crPlanRepair')
        p.click('.dialogAccept')
        app.ready()
        p.reload()
        app.ready()
        hours(app,200)
        assert app.rev()==before['revision']+1 and app.w2()['model']==before['model']
        assert not p.evaluate(inspect)
        print('D1-R15 PASS confirmed migration + single metadata correction; appended revision; unchanged model')
    app.close()

def conflict(browser):
    app=App(browser,data=sample())
    app.migrate()
    correct(app)
    p=app.p
    p.evaluate("""async()=>{
      const {localStore}=await import('/service-core/storage-local.mjs');
      const {proposal}=await import('/service-core/plan-change.mjs');
      const store=localStore(null,()=>null),h=await store.read();
      const p=h.model.bikes[0].plans[0].plan;
      const c=proposal(JSON.parse(h.garage).bikes.a,p,{k:'fork-full',hours:125},h.revision);
      window.storeD=store;
      window.req={id:'apply-once',profileId:'guest',expectedRevision:h.revision,change:{...c,confirmed:true}};
      for(const patch of [{catalogue:'obsolete'},{revision:0},{planRevision:0},{component:null},{mount:'previous'},{confirmed:false}]){
        let refused=false;
        try{await store.commit({...req,change:{...req.change,...patch}})}
        catch(e){refused=['planConflict','revisionConflict'].includes(e.message)}
        if(!refused || (await store.read()).revision!==h.revision)throw Error('stale proposal');
      }
    }""")
    print('D1-R10 PASS stale catalogue, garage, plan, equipment, mount and missing consent rejected')
    before=app.w2()
    assert p.evaluate("""async()=>{
      const original=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function(v,k){
        if(k==='head'){throw new DOMException('abort','AbortError')}
        return original.call(this,v,k)
      };
      try{await storeD.commit(req)}catch(e){return e.name==='AbortError'}
      finally{IDBObjectStore.prototype.put=original}
    }""")
    assert p.evaluate("""async()=>{try{await storeD.read()}catch(e){return e.message==='recoveryRequired'}}""")
    request=p.evaluate('req')
    p.reload()
    app.ready('blocked')
    p.click('#moreBtn')
    p.click('#crRecover')
    p.click('.dialogAccept')
    app.ready()
    hours(app,125)
    result=app.w2()
    assert result['revision']==before['revision']+1
    assert p.evaluate("""async req=>{
        const {localStore}=await import('/service-core/storage-local.mjs');
        const s=localStore(null,()=>null)
        const r=await s.commit(req)
        if(r.revision!==req.expectedRevision+1)return false
        try{await s.commit({...req,id:'other'})}catch(e){return e.message==='revisionConflict'}
    }""",request)
    assert app.w2()==result
    print('D1-R11 PASS identical operation retry no extra revision')
    print('D1-R12 PASS abort after W1, journal blocked, resume after reload, stale competing commit refused')
    app.close()

with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
    path=Path(os.environ['D1_OLD_ZIP'])
    assert sha256(path.read_bytes()).hexdigest()=='52c7fee3ecc506df86abee6970c281f627ff0a03403209bc0062f212e32d09d7'
    with zipfile.ZipFile(path) as z:z.extractall(d)
    browser=launch(pw)
    historical(browser,Path(d),False)
    historical(browser,Path(d),True)
    conflict(browser)
    browser.close()

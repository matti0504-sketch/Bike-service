"""Additional C-R.3 integration probes. Run on the offline build."""
from cr_browser import App,launch,sync_playwright,garage
from local_history_browser import rule,ride
from local_service_core import wait,upload
from copy import deepcopy
from time import perf_counter

def settings(browser):
    app=App(browser)
    p=app.p
    app.migrate()
    p.click('#moreBtn')
    for key,values in [('Currency','EUR USD GBP CZK CHF PLN EUR'),('Speed','mph km/h'),
                       ('Pressure','PSI bar'),('Distance','mi km mi')]:
        for value in values.split():
            p.select_option('#setting'+key,value)
            assert p.evaluate('k=>bsRegional.get(k)',key.lower())==value
    p.fill('#crZone','America/New_York')
    p.click('#crStart')
    p.click('.dialogAccept')
    app.changed(1)
    assert app.w2()['model']['timeZone']=='America/New_York'
    p.click('#closeMoreModal')
    rule(app,'km','10')
    assert app.w2()['model']['bikes'][0]['plans'][0]['plan']['override']['conditions'][-1]['interval']=='16093440'
    assert app.w1()['bikes']['a']['history'][1]['currency']=='PLN'
    assert app.w2()['model']['bikes'][0]['plans'][0]['anchors']['distance-start']['kind']=='observation'
    print('settings, zone, observation, miles PASS')
    # Interrupt the IDB head transaction after W1 has advanced.
    p.evaluate("""()=>{const put=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function(v,k){
        if(k==='head'){this.transaction.abort();throw new DOMException('abort','AbortError')}
        return put.call(this,v,k)
      }}""")
    ride(p)
    app.ready('blocked')
    before=app.w1()
    assert before['bikes']['a']['km']>1000
    p.reload()
    app.ready('blocked')
    p.click('#moreBtn')
    p.click('#crRecover')
    with p.expect_navigation():p.click('.dialogAccept')
    app.ready()
    assert app.w1()==before and app.w2()['revision']==4
    incoming=deepcopy(garage)
    incoming['bikes']['a']['name']='Archive'
    p.evaluate("""()=>{const put=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function(v,k){
        if(k==='migration'){this.transaction.abort();throw new DOMException('abort','AbortError')}
        return put.call(this,v,k)
      }}""")
    upload(p,incoming)
    p.click('.dialogAccept')
    app.ready('blocked')
    p.reload()
    app.ready('blocked')
    p.click('#moreBtn')
    p.click('#crRecover')
    with p.expect_navigation():p.click('.dialogAccept')
    app.ready()
    assert app.w1()==incoming
    from local_service_core import restore
    restore(app)
    assert app.w1()==before
    print('aborted ride + interrupted import + recovery/undo PASS')
    app.close()

def mounts(browser):
    data=deepcopy(garage)
    a=data['bikes']['a']
    a['equipment']={'tire':{'type':'Tubeless','model':'Test'},'fork':{'type':'Amortyzowany','model':'Test'}}
    for key in ['tire','milk','fork-small','fork-full']:
        a['services'].append(dict(id='cfg-'+key,name=key,days=30,lastDate='2025-03-10',lastHours=90))
    app=App(browser,data=data)
    app.migrate()
    p=app.p
    p.click('[data-view=service]')
    p.click('[data-done=cfg-fork-full]')
    p.check('#crConfirm')
    p.check('#crExtra input')
    p.click('[data-method=Samodzielnie]')
    p.fill('#svcPartsCost','13')
    p.click('#serviceModalForm [type=submit]')
    app.changed(1)
    a=app.w1()['bikes']['a']
    assert len(a['history'])==4 and a['services'][-1]['lastEventId']==a['services'][-2]['lastEventId']
    print('two confirmed scopes, one charge PASS')
    p.click('[data-view=garage]')
    p.click('#replaceComponentBtn')
    p.check('[data-replace=tire]')
    p.select_option('#replace-method-tire','Samodzielnie')
    p.click('#bikeModalForm [type=submit]')
    p.click('.dialogAccept')
    app.changed(2)
    a=app.w1()['bikes']['a']
    assert a['history'][0]['kind']=='replacement'
    plans={x['plan']['planId']:x for x in app.w2()['model']['bikes'][0]['plans']}
    assert plans['cfg-tire']['plan']['mountId']==a['history'][0]['id']
    assert plans['cfg-milk']['anchors']['service-baseline']['date']=='2025-03-10'
    assert next(s for s in a['services'] if s['id']=='cfg-milk')['lastDate']=='2025-03-10'
    print('replacement and Tubeless isolation PASS')
    app.close()

def large(browser):
    data=deepcopy(garage)
    a=data['bikes']['a']
    a['history']+=[dict(kind='ride',date='2025-03-13',h=0.1,km=1,id=f'r-{n+100}',title='Trail') for n in range(500)]
    start=perf_counter()
    app=App(browser,data=data)
    startup=perf_counter()-start
    app.migrate()
    elapsed=perf_counter()-start-startup
    p=app.p
    p.click('[data-view=history]')
    assert p.locator('#historyList .hist-item').count()==503
    size=p.evaluate("""async()=>{const db=(await import('/service-core/storage-local.mjs')).localStore(null,()=>null);
        const t=performance.now();await db.read();const t1=performance.now();
        const box=await db.exportFull();return [t1-t,performance.now()-t1,new Blob([bsProfiles.getData()]).size,
        box.bytes.byteLength,(await navigator.storage.estimate()).usage]}""")
    print('503 rows, startup/migration s',round(startup,3),round(elapsed,3),'read+validation/export ms then','W1/export/origin bytes',size)
    app.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=launch(pw)
        for test in (settings,mounts,large):test(browser)

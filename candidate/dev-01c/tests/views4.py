from cr_browser import App,garage,launch,sync_playwright
from copy import deepcopy
from local_history_browser import rule,ride
from local_service_core import upload
import traceback

def views(browser,lang):
    d=deepcopy(garage)
    a=d['bikes']['a']
    a['name']='Alpine Mountain Pro Competition Series Full Suspension 29'
    a['services'] += [dict(id='level'+str(i),name='Workshop '+str(i),hours=n,lastHours=90 if n else None,lastDate='2025-03-10') for i,n in enumerate([20,12,10,9,0])]
    a['services'][-1].update(hours=10,lastHours=None)
    app=App(browser,lang,data=d)
    p=app.p
    app.ready('w1')
    for view in ['garage','service','ride','history','costs','settings']:
        if view=='settings':p.click('#moreBtn')
        else:p.click('[data-view='+view+']')
        p.wait_for_timeout(300)
        if view=='service':
            badges=p.locator('.svc-badge:visible').evaluate_all('xs=>xs.map(e=>e.className)')
            print(lang,sorted(set(badges)))
            assert len(set(badges))>=5
        if view=='ride':
            p.fill('#rideKm','1')
            assert p.evaluate("document.activeElement.id==='rideKm'")
        for width in [320,340,360,375,390,412,430]:
            p.set_viewport_size(dict(width=width,height=844))
            p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(view,width)
            if view!='settings':
                assert p.locator('.view-nav [data-view]:visible').count()==5
            if view=='ride':assert p.locator('#rideForm [type=submit]').is_visible()
            if width==375 and lang=='en' and view in ['ride','settings','costs']:app.shot(view)
    app.close()
    print('R01',lang,'6 x 7 PASS')

def units(browser,lang,region,value):
    app=App(browser,lang,region)
    p=app.p
    app.migrate()
    rule(app,'km',value)
    def interval():return app.w2()['model']['bikes'][0]['plans'][0]['plan']['override']['conditions'][-1]['interval']
    assert interval()=='1500000'
    for unit in ['km','mi','km']:
        p.click('#moreBtn')
        p.select_option('#settingDistance',unit)
        p.click('#closeMoreModal')
        p.click('[data-view=service]')
        p.click('[data-instruction=fork]')
        p.locator('#guideMeta details summary').first.click()
        meta=p.inner_text('#guideMeta')
        print('U02',lang,region,unit,meta[-110:])
        assert unit in meta and 'h' in meta and (value in meta if unit=='km' else value[1] in meta)
        p.click('#closeGuideModal')
        assert interval()=='1500000'
    app.close()

def safety(browser):
    app=App(browser)
    p=app.p
    app.migrate()
    d=deepcopy(garage)
    payload='<img src=x onerror=window.bad=1>'
    d['bikes']['a']['name']=payload
    d['bikes']['a']['history'][0]['title']=payload
    upload(p,d)
    with p.expect_navigation():p.click('.dialogAccept')
    app.ready()
    assert app.w1()['bikes']['a']['name']==payload
    for view in ['garage','history','service','costs']:
        p.click('[data-view='+view+']')
        assert p.evaluate("!window.bad&&!document.querySelector('img[src=x]')")
    assert p.evaluate("""async()=>{const {decodeBackup}=await import('/service-core/portable.mjs')
      try{await decodeBackup(new Uint8Array(64*1024*1024+1))}catch(e){return e.message==='invalidCopy'}}""")
    print('XSS import and 64 MiB + 1 rejected PASS')
    app.close()

def guide(browser):
    d=deepcopy(garage)
    a=d['bikes']['a']
    a['services'][0]['annual']=False
    a['equipment']['shock']=dict(model='RockShox Super Deluxe 2023',type='Powietrzny')
    for i in ['50','200']:a['services'].append(dict(id='c-sd-'+i,name='Super Deluxe '+i,hours=int(i),lastDate='2025-03-10',lastHours=90))
    app=App(browser,data=d)
    p=app.p
    before=app.w1()
    p.click('[data-view=service]')
    for key in ['fork','c-sd-50','c-sd-200','custom']:
        p.click('[data-instruction='+key+']')
        print('Z05 Z09',key,p.inner_text('#guideMeta')[:110],p.inner_text('#guideManual')[:90])
        if key=='fork':assert '138.0' in p.inner_text('#guideMeta')
        assert p.evaluate("document.querySelector('#guideManual').innerText.includes(bsI18n.text('scGuideMissing'))")
        p.click('#closeGuideModal')
    assert before==app.w1()
    app.migrate()
    rule(app,'km','20',mode='ANY')
    ride(p)
    app.changed(2)
    p.click('[data-view=service]')
    p.locator('[data-guide=fork] summary').first.click()
    print('P01 after 20 km',p.locator('[data-guide=fork]').first.inner_text()[:140])
    app.close()

if __name__=='__main__':
    import sys
    tasks={lang:(views,lang) for lang in 'pl en de fr it es cs'.split()}
    tasks.update(enPL=(units,'en','pl-PL','1,5'),plUS=(units,'pl','en-US','1.5'),guide=(guide,),safety=(safety,))
    with sync_playwright() as pw:
        browser=launch(pw)
        failures=[]
        for key in sys.argv[1:] or tasks:
            test,*args=tasks[key]
            try:test(browser,*args)
            except Exception:
                print('FAIL',key)
                failures.append(key)
                traceback.print_exc(limit=2)
                for c in browser.contexts:c.close()
        assert not failures,failures

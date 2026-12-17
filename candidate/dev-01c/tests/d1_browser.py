"""DEV-02B-R. Local Chromium only, generated guest garages."""
from copy import deepcopy
from pathlib import Path
import os,json
from cr_browser import App,garage,launch,sync_playwright
from adr001 import export,begin,accept

site=Path(os.environ['CR_BUILD'])
key='cfg-fork-full'
offer='[data-accept-plan=cfg-fork-full]'
def sample(custom=False):
    d=deepcopy(garage)
    a=d['bikes']['a']
    del d['bikes']['b']
    a['equipment']={'fork':dict(type='Amortyzowany',model='RockShox ZEB 2024'),'shock':dict(type='Brak',model='')}
    a['hours']=215
    a['history'][1]['serviceId']=key
    s=a['services'][0]
    s.update(id=key,hours=200,annual=False)
    if custom:s.update(hours=40,customInterval=40,customUnit='h',source='Własny')
    a['services']=[s]
    return d

class Traced(App):
    def route(self,r):
        if r.request.url.endswith('/service-notices.js'):
            return r.fulfill(content_type='text/javascript',body=(self.base/'service-notices.js').read_text()+"""
              window.trace=[];
              const actual=window.bsServiceNotices;
              window.bsServiceNotices={...actual,local(snapshot,now){
                trace.push(snapshot);return actual.local(snapshot,now);
              }};""")
        return super().route(r)

def edit(p):
    p.click('[data-view=garage]')
    p.click('[data-edit-bike=a]')
    p.locator('#bikeModalForm').wait_for()
def correct(app,brand='FOX',family='36'):
    p=app.p
    edit(p)
    p.select_option('#brand_fork',brand)
    p.select_option('#family_fork',family)
    p.fill('#detail_fork','2024')
    assert not p.locator(offer).count()
    n=app.rev()
    p.click('#bikeModalForm [type=submit]')
    app.changed(n)
def plan(app):
    return next(i for i in app.w2()['model']['bikes'][0]['plans'] if i['plan']['planId']==key)
def hours(app,h):
    s=next(s for s in app.w1()['bikes']['a']['services'] if s['id']==key)
    q=plan(app)['plan']
    assert s['hours']==h and (q.get('override') or q)['conditions'][0]['interval']==str(10*h)
def timeline(app,level):
    app.notice()
    entry=app.p.evaluate("trace.at(-1).items.find(x=>x.service==='cfg-fork-full')")
    assert entry['timeline'][0]['status']==level and len(entry['timeline'])==1,entry
    return entry['cycle']
def check(browser):
    app=Traced(browser,data=sample())
    p=app.p
    app.migrate()
    original=app.w2()['model']['bikes'][0]['history']
    entries=app.w1()['bikes']['a']['history']
    anchor=plan(app)['anchors']
    cycle=timeline(app,0)
    hours(app,200)
    print('D1-R14 PASS migration 200 h')
    correct(app)
    hours(app,200)
    assert app.w1()['bikes']['a']['equipment']['fork']['model']=='FOX 36 2024'
    print('D1-R01 PASS W1=W2=200')
    p.reload()
    app.ready()
    hours(app,200)
    assert timeline(app,0)==cycle
    print('D1-R03 PASS restart')
    edit(p)
    assert '125' in p.inner_text('#intervalFields')
    assert p.input_value('#interval-fork-full')=='200'
    p.fill('#interval-fork-full','44')
    assert p.is_disabled(offer)
    p.click('#closeBikeModal')
    edit(p)
    print('D1-R10 PASS dirty interval invalidates proposal')
    n=app.rev()
    p.click(offer)
    p.click('.dialogCancel')
    hours(app,200)
    assert app.rev()==n
    print('D1-R05 PASS cancel')
    p.click(offer)
    p.click('.dialogAccept')
    app.changed(n)
    hours(app,125)
    assert plan(app)['plan']['revision']==app.rev()
    print('D1-R04 PASS separate consent 125 h')
    assert timeline(app,2)==cycle
    assert p.inner_text('.service-overview-item.due strong:visible')=='1'
    p.click('[data-view=service]')
    assert 'due' in p.locator('[data-guide=cfg-fork-full] .svc-badge').first.get_attribute('class')
    print('D1-R18 PASS garage/schedule due')
    print('D1-R19 PASS real local snapshot current -> due; same cycle, no h prediction')
    assert anchor==plan(app)['anchors'] and original==app.w2()['model']['bikes'][0]['history']
    assert entries==app.w1()['bikes']['a']['history']
    print('D1-R06 D1-R20 PASS anchors, revisions, original entries and costs')
    raw,receipt=export(app)
    restored=App(browser)
    begin(restored.p,raw,receipt)
    accept(restored.p)
    restored.ready()
    hours(restored,125)
    assert restored.w2()['model']==app.w2()['model']
    print('D1-R17 PASS fresh context ADR-001 full model with planV1')
    restored.close()
    correct(app,'RockShox','ZEB')
    hours(app,125)
    assert timeline(app,2)==cycle
    print('D1-R02 PASS reverse 125 h')
    p.click('#replaceComponentBtn')
    p.check('[data-replace=fork]')
    p.select_option('#brand_fork','FOX')
    p.select_option('#family_fork','36')
    p.fill('#detail_fork','2024')
    p.select_option('#replace-method-fork','Samodzielnie')
    p.fill('#replace-parts-fork','11')
    n=app.rev()
    p.click('#bikeModalForm [type=submit]')
    p.click('.dialogAccept')
    app.changed(n)
    new=plan(app)
    assert new['plan']['mountId']==new['plan']['cycleAnchorId']
    assert new['anchors']['service-baseline']['counters']['h']=='2150'
    assert app.w1()['bikes']['a']['history'][0]['partsCost']==11
    hours(app,125)
    print('D1-R08 PASS physical replacement new mount and cycle, 11 PLN')
    app.close()
    d=sample()
    d['bikes']['a']['equipment']['fork']['model']='FOX 36 2024'
    app=App(browser,data=d)
    p=app.p
    edit(p)
    assert p.input_value('#interval-fork-full')=='200'
    p.click('#bikeModalForm [type=submit]')
    p.wait_for_selector('#bikeModalForm',state='hidden')
    assert next(s for s in app.w1()['bikes']['a']['services'] if s['id']==key)['hours']==200
    app.migrate()
    edit(p)
    assert p.is_visible(offer)
    n=app.rev()
    p.click('#bikeModalForm [type=submit]')
    app.changed(n)
    hours(app,200)
    print('D1-R09 PASS saved 200 vs supplied 125, ordinary W1/W2 saves keep plan')
    app.close()
    app=App(browser,data=sample(True))
    app.migrate()
    correct(app)
    hours(app,40)
    edit(app.p)
    assert not app.p.locator(offer).count()
    print('D1-R07 PASS custom 40 h takes precedence')
    app.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=launch(pw)
        check(browser)
        browser.close()

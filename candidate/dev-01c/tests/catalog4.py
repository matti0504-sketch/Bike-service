"""Supply synthetic release evidence only in the isolated test context."""
import json
from copy import deepcopy
from cr_browser import App,garage,launch,sync_playwright
from local_service_core import wait

section=dict(approved=True,documentId='fixture',revision='1',section='test',url='https://www.sram.com/')
content={l:dict(summary='TEST AIR',steps=['TEST ONLY']) for l in 'pl en de fr it es cs'.split()}
catalog=[
 dict(part='shock',serviceId='c-sd-50',variant=dict(id='test',model='RockShox Super Deluxe 2023',code='2023',type='Powietrzny'),
      guide=dict(**section,content=content)),
 dict(part='tire',serviceId='cfg-tire',variant=dict(id='test',model='Test X',code='X',type='Tubeless'),
      interval=dict(**section,conditions=[dict(unit='h',interval='100')]))]

class Catalog(App):
    def route(self,r):
        if r.request.url.endswith('/service-core/evidence.mjs'):
            js=(self.base/'service-core/evidence.mjs').read_text()
            assert js.count('Object.freeze([])')==1
            r.fulfill(body=js.replace('Object.freeze([])','Object.freeze('+json.dumps(catalog)+')'),content_type='text/javascript')
        else:super().route(r)

d=deepcopy(garage)
a=d['bikes']['a']
a['equipment']=dict(shock=dict(type='Powietrzny',model='RockShox Super Deluxe 2023'),
                    fork=dict(type='Amortyzowany',model='Test 2024'),tire=dict(type='Tubeless',model='Test X'))
for key in ['c-sd-50','c-sd-200','cfg-tire','cfg-fork-small','cfg-shock-small']:
    a['services'].append(dict(id=key,name=key,lastHours=90,lastDate='2025-03-10',hours=50))
a['services'][4].update(customInterval=50,customUnit='h',source='Własny')
with sync_playwright() as pw:
    browser=launch(pw)
    app=Catalog(browser,data=d)
    p=app.p
    app.migrate()
    def plans():return {x['plan']['planId']:x for x in app.w2()['model']['bikes'][0]['plans']}
    def guide(key):
        p.click('[data-view=service]')
        p.click('[data-instruction='+key+']')
        if key=='cfg-tire' and p.evaluate("bsI18n.language==='en'"):
            assert p.evaluate("document.querySelector('#guideManual').innerText.includes(bsI18n.text('scGuideMissing'))")
            assert not p.locator('#guideDetails .guide-meta ul').count()
            assert p.inner_text('#guideDetails h3')==p.evaluate("bsI18n.text('scGenericGuide')")
            print('Z06 no verified instructions or materials from interval proof PASS')
        result=p.inner_text('#guideDetails'),p.inner_text('#guideMeta')
        p.click('#closeGuideModal')
        return result
    assert 'TEST AIR' in guide('c-sd-50')[0]
    assert 'TEST AIR' not in guide('c-sd-200')[0]
    print('Z05 local synthetic small-only proof PASS')
    assert 'Interwał własny' in guide('cfg-tire')[1]
    old=plans()['cfg-tire']['anchors']
    p.click('#moreBtn')
    with p.expect_navigation():p.select_option('#bsLanguage','en')
    app.ready()
    wait(p,"bsI18n.language==='en'")
    if p.locator('#closeMoreModal').is_visible():p.click('#closeMoreModal')
    def edit():
        p.click('[data-view=garage]')
        p.click('[data-edit-bike=a]')
        p.locator('#bikeModalForm').wait_for()
    def save(replace=False):
        n=app.rev()
        p.click('#bikeModalForm [type=submit]')
        if replace:p.click('.dialogAccept')
        app.changed(n)
    edit()
    p.click('[data-reset=tire]')
    save()
    title=guide('cfg-tire')[1]
    print('Z08',title)
    assert p.evaluate("bsI18n.text('scSourceVerified')") in title
    assert plans()['cfg-tire']['anchors']==old
    print('Z08 PL to EN reset and unchanged anchor PASS')
    def replace(name):
        p.click('[data-view=garage]')
        p.click('#replaceComponentBtn')
        p.check('[data-replace=tire]')
        p.fill('#model_tire',name)
        p.select_option('#replace-method-tire','Samodzielnie')
        save(True)
        return plans()['cfg-tire']['plan']['mountId']
    first=replace('Model 2022')
    previous=plans()
    edit()
    p.fill('#model_tire','Model 2023')
    save()
    assert app.w1()['bikes']['a']['equipment']['tire']['model']=='Model 2023'
    assert plans()['cfg-tire']['anchors']==previous['cfg-tire']['anchors']
    assert plans()['cfg-tire']['plan']['mountId']==first
    second=replace('Model 2024')
    assert second!=first
    for key in ['cfg-fork-small','cfg-shock-small']:
        assert plans()[key]['anchors']==previous[key]['anchors']
    assert {first,second}<={e['id'] for e in app.w1()['bikes']['a']['history']}
    print('H12 model year correction, two replacements, fork and shock isolated PASS')
    app.close()

"""Two independent catalogue editions and concurrent real Chromium pages, offline."""
from cr_browser import App,launch,sync_playwright,origin
from d1_browser import sample,correct,edit,hours
from hashlib import sha256
import json

class Editions(App):
    second=False
    def route(self,r):
        path=r.request.url.split('?')[0]
        if self.second and path.endswith(('catalogue-release.mjs','catalogue-data.mjs')):
            raw=(self.base/'service-core/catalogue-data.mjs').read_text().split('data=')[1].split(';\n')[0]
            data=json.loads(raw)
            data['release']=2
            data['estimates']=[]
            body=json.dumps(data,ensure_ascii=False,separators=(',',':'))
            sig=sha256(body.encode()).hexdigest()
            code="export const release='2-"+sig+"';" if path.endswith('release.mjs') else 'export const data='+body+';'
            return r.fulfill(content_type='text/javascript',body=code)
        return super().route(r)

make="""async()=>{
 const {localStore}=await import('/service-core/storage-local.mjs');
 const {proposal}=await import('/service-core/plan-change.mjs');
 const s=localStore(null,()=>null),h=await s.read();
 const q=proposal(JSON.parse(h.garage).bikes.a,h.model.bikes[0].plans[0].plan,{k:'fork-full',hours:125},h.revision);
 window.applyPlan=async id=>{try{return (await s.commit({id,profileId:'guest',expectedRevision:h.revision,change:{...q,confirmed:true}})).revision}catch(e){return e.message}};
 return q.catalogue
}"""
with sync_playwright() as pw:
    browser=launch(pw)
    print(browser.version)
    app=Editions(browser,data=sample())
    app.migrate()
    correct(app)
    p=app.p
    assert app.w1()['bikes']['a']['equipment']['fork']['catalogModel']
    before=app.w2()
    assert 'E-M' in p.evaluate(make)
    app.second=True
    assert p.evaluate("applyPlan('stale')")=='catalogueUnavailable'
    assert app.w2()==before
    other=app.ctx.new_page()
    other.goto(origin)
    other.wait_for_selector('body[data-storage=w2]')
    assert '2-' in other.evaluate(make)
    assert app.w2()==before
    print('C2 PASS release 2 without rule, stale tab refused, unchanged W1/W2')
    assert other.evaluate("applyPlan('confirmed')")==before['revision']+1
    assert p.evaluate("applyPlan('race')")=='revisionConflict'
    hours(app,125)
    after=app.w2()
    other.close()
    app.second=False
    p.reload()
    app.ready()
    assert app.w2()==after
    print('C3 PASS second page commits D1 fallback, first conflicts, replay on release 1 unchanged')
    app.close()
    app=App(browser)
    app.migrate()
    p=app.p
    p.click('[data-view=garage]')
    p.click('[data-edit-bike=b]')
    p.select_option('#brand_motor','Shimano')
    p.fill('#filter_motor','DU-EP801')
    p.select_option('#family_motor','EP8 (DU-EP801)')
    assert p.inner_text('#variant_motor')=='DU-EP801'
    n=app.rev()
    p.click('#bikeModalForm [type=submit]')
    app.changed(n)
    motor=app.w1()['bikes']['b']['equipment']['motor']
    assert motor['catalogVariant']=='V-DU-EP801' and motor['modelCode']=='DU-EP801'
    assert json.loads(app.w2()['garage'])['bikes']['b']['equipment']['motor']==motor
    print('C4 PASS explicit Shimano variant ID and code in both projections')
    app.close()
    labels=set()
    for lang in 'pl en de fr it es cs'.split():
        app=App(browser,lang=lang,data=sample())
        p=app.p
        edit(p)
        labels.add(p.get_attribute('#filter_fork','placeholder'))
        for width in [320,430]:
            p.set_viewport_size(dict(width=width,height=820))
            p.select_option('#brand_fork','FOX')
            p.fill('#filter_fork','36')
            assert p.locator('#family_fork option[data-model-id]').count()==1
            p.select_option('#family_fork','36')
            assert p.evaluate("""()=>['filter_fork','family_fork','variant_fork'].every(id=>{
              const x=document.getElementById(id),b=x.getBoundingClientRect();
              return b.left>=0 && b.right<=innerWidth+1 && x.scrollWidth<=x.clientWidth+1})"""),lang
            assert p.inner_text('#variant_fork')
        if lang=='pl':
            print('E1',p.evaluate("""async()=>{
              const db=await import('/service-core/catalogue.mjs');
              const t=performance.now();let hits=0;
              for(let i=0;i<1000;i++)hits+=db.search('motor','ep8').length;
              return {ms:performance.now()-t,hits}
            }"""))
            p.select_option('#brand_fork','__other')
            p.fill('#model_fork','Custom XYZ')
            assert p.input_value('#model_fork')=='Custom XYZ'
        assert not app.errors,app.errors
        print('E2',lang,'320/430 PASS')
        app.close()
    assert len(labels)==7 and None not in labels
    browser.close()

"""C-R.3A only. Synthetic offline profiles, real browser storage."""
from copy import deepcopy
from cr_browser import App,launch,sync_playwright,garage
from local_service_core import conflict,transfer,wait


def mount(browser):
    data=deepcopy(garage)
    a=data['bikes']['a']
    a['equipment']['tire']={'type':'Tubeless','model':'Original'}
    for key in ['tire','milk']:
        a['services'].append(dict(id='cfg-'+key,name=key,days=30,lastDate='2025-03-10',lastHours=90))
    app=App(browser,data=data)
    app.migrate()
    p=app.p
    def replace(name):
        n=app.rev()
        p.click('#replaceComponentBtn')
        p.check('[data-replace=tire]')
        p.fill('#model_tire',name)
        p.select_option('#replace-method-tire','Samodzielnie')
        p.fill('#replace-parts-tire','17')
        p.click('#bikeModalForm [type=submit]')
        p.click('.dialogAccept')
        app.changed(n)
        return app.w1()['bikes']['a']['history'][0]['id']
    def plans():
        return {x['plan']['planId']:x for x in app.w2()['model']['bikes'][0]['plans']}
    first=replace('First')
    old=plans()
    second=replace('Second')
    p.click('[data-view=history]')
    delete=f'#historyList [data-entry-delete="{second}"]'
    p.click(delete)
    assert 'First' in p.inner_text('#bikeDialog') and first in p.inner_text('#bikeDialog')
    p.click('.dialogCancel')
    assert plans()['cfg-tire']['plan']['mountId']==second
    p.click(delete)
    p.click('.dialogAccept')
    app.changed(3)
    p.reload()
    app.ready()
    assert plans()['cfg-tire']['plan']['mountId']==first
    assert plans()['cfg-tire']['anchors']==old['cfg-tire']['anchors']
    assert plans()['cfg-milk']==old['cfg-milk']
    bike=app.w1()['bikes']['a']
    assert bike['equipment']['tire']['model']=='First'
    expense=[e for e in bike['history'] if e['id']==second]
    assert len(expense)==1 and expense[0]['amount']==17 and expense[0]['currency']=='PLN'
    versions=[e for e in app.w2()['model']['bikes'][0]['history']['revisions'] if e['id']==second]
    assert [v['revision'] for v in versions]==[1,2] and versions[-1]['deleted']
    assert versions[0]['counters']==versions[1]['counters']=={'h':'1000','km':'1000000000'}
    print('mount cancel/confirm, retained cost, revision, Tubeless and replay PASS')
    p.click('[data-view=history]')
    p.click('#historyList [data-entry-delete="s-20"]')
    p.click('.dialogAccept')
    wait(p,'document.querySelector("#toast").textContent.includes("podstawy W1")')
    assert app.w1()['bikes']['a']==bike and app.rev()==4
    print('missing W1 fallback rejected with explanation PASS')
    p.click('[data-view=service]')
    p.click('[data-done=cfg-tire]')
    p.check('#crConfirm')
    p.click('[data-method=Samodzielnie]')
    p.click('#serviceModalForm [type=submit]')
    app.changed(4)
    p.click('[data-view=history]')
    p.click(f'#historyList [data-entry-delete="{first}"]')
    p.click('.dialogAccept')
    wait(p,'document.querySelector("#toast").textContent.includes("montaż")')
    assert plans()['cfg-tire']['plan']['mountId']==first and app.rev()==5
    assert app.w2()['model']['bikes'][0]['history']['revisions'][-1]['mountId']==first
    print('later service stays on its own mount PASS')
    app.close()

def backup(browser):
    transfer(browser,only_backup=True)

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=launch(pw)
        for test in (mount,conflict,backup):test(browser)

"""Round trips in isolated Chromium. 138.0 served unchanged at the same origin."""
import os
from pathlib import Path
from cr_browser import App, root, legacy, launch, sync_playwright, garage
from local_history_browser import service, ride, rule
import json
from copy import deepcopy


def wait(p,code):
    for _ in range(80):
        if p.evaluate(code):return
        p.wait_for_timeout(50)
    raise AssertionError(code)

def upload(p,doc):
    p.set_input_files('#importFile',{'name':'backup.json','mimeType':'application/json',
                                   'buffer':json.dumps(doc,ensure_ascii=False,separators=(',',':')).encode()})

def download(p,full):
    p.click('#moreBtn')
    with p.expect_download() as save:
        if full:
            p.click('#crExport')
        else:
            assert 'bez W2' in p.inner_text('[data-cr=legacy]')
            p.locator('details:has(#exportBtn) > summary').click()
            p.click('#exportBtn')
            p.click('.dialogAccept')
    if full:p.click('#closeMoreModal')
    return json.loads(save.value.path().read_text())

def restore(app,doc=None):
    p=app.p
    if doc is None:
        p.click('#moreBtn')
        p.click('#crUndo')
    else:upload(p,doc)
    with p.expect_navigation():p.click('.dialogAccept')
    app.ready()

def transfer(browser,only_backup=False):
    app=App(browser)
    p=app.p
    app.migrate()
    rule(app,'h','35','replace')
    rule(app,'km','150')
    service(app)
    original=app.w1()
    full=download(p,True)
    w1=download(p,False)
    assert w1==original and w1['bikes']['a']['services'][0]['hours']==35
    assert not any(k in json.dumps(full) for k in ['accessToken','subscription','privateKey','endpoint','password'])
    assert full['payload']['current']['prefs']['bikeservice_language_v1']=='pl'
    state=app.w2()
    assert state['model']['autoApply']==False
    ride(p)
    app.changed(4)
    newer=app.w1()
    assert newer!=original
    for damage in ['removed','hash','rehashed','other','schema']:
        print(damage)
        wrong=deepcopy(full)
        if damage=='removed': del wrong['payload']['migration']
        if damage=='hash':wrong['sha256']='0'*64
        if damage=='other':wrong['payload']['profileId']='uid:other'
        if damage=='schema':wrong['payload']['schema']=99
        if damage=='rehashed':
            wrong['payload']['current']['prefs']['bikeservice_language_v1']='it'
            wrong['sha256']=p.evaluate("""async payload=>Array.from(new Uint8Array(
              await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)))),
              x=>x.toString(16).padStart(2,'0')).join('')""",wrong['payload'])
        p.eval_on_selector('#toast','e=>e.textContent=""')
        upload(p,wrong)
        wait(p,'document.querySelector("#toast").textContent.length>0')
        assert not p.locator('#bikeDialog').count()
        assert app.w1()==newer and app.w2()['revision']==5
    upload(p,full)
    p.locator('#bikeDialog').wait_for()
    assert 'W2 · 4' in p.inner_text('#bikeDialog') and 'Ridge Enduro' in p.inner_text('#bikeDialog')
    p.click('.dialogCancel')
    assert app.w1()==newer
    restore(app,full)
    assert app.w1()==original and app.w2()['model']==state['model']
    restore(app)
    assert app.w1()==newer
    print('M06 full + rejection x5 + restore newer archive PASS')
    if only_backup:
        app.close()
        fresh=App(browser)
        q=fresh.p
        first=fresh.w1()
        upload(q,full)
        wait(q,'document.querySelector("#toast").textContent.includes("pochodzenia")')
        assert fresh.w1()==first and fresh.w2() is None
        q.eval_on_selector('#toast','e=>e.textContent=""')
        fresh.migrate()
        upload(q,full)
        wait(q,'document.querySelector("#toast").textContent.includes("pochodzenia")')
        assert fresh.w1()==first and fresh.w2()['revision']==1
        q.evaluate('''()=>{bsProfiles.select("A");bsProfiles.saveData(localStorage.bikeservice_public_v1);
                       bsSyncHost.select("A")}''')
        fresh.ready('w1')
        upload(q,full)
        wait(q,'document.querySelector("#toast").textContent.includes("Inny profil")')
        assert fresh.w2() is None
        fresh.close()
        print('fresh profile no receipt, foreign owner rejected PASS')
        return
    # Move the old garage through the real 138.0 file handler.
    app.base=legacy
    p.reload()
    upload(p,w1)
    p.click('.dialogAccept')
    wait(p,"JSON.parse(localStorage.bikeservice_public_v1).bikes.a.hours===100")
    assert app.w1()['bikes']['b']['photo']==w1['bikes']['b']['photo']
    assert app.w1()['bikes']['a']['services'][0]['hours']==35
    assert app.w1()['bikes']['a']['history'][0]['id']==w1['bikes']['a']['history'][0]['id']
    print('M05 real 138.0 import PASS')
    # Use a second installation for M07. An actual older writer changed the first.
    incoming=app.w1()
    app.close()
    app=App(browser)
    app.migrate()
    p=app.p
    rule(app,'km','15')
    prior=app.w2()
    restore(app,incoming)
    assert app.w1()==incoming
    assert 'km' not in app.w2()['model']['bikes'][0]['plans'][0]['byUnit']
    restore(app)
    assert app.w2()['model']==prior['model']
    print('M07 overlap + archive PASS')
    app.close()

def conflict(browser):
    app=App(browser)
    p=app.p
    app.migrate()
    service(app)
    key=app.w1()['bikes']['a']['history'][0]['id']
    p.click('[data-view=costs]')
    p.click(f'[data-cost-only=true][data-entry-edit="{key}"]')
    p.fill('#svcPartsCost','63')
    p.check('#crConfirm')
    p.click('#serviceModalForm [type=submit]')
    app.changed(2)
    prior=app.w2()
    app.base=legacy
    p.reload()
    ride(p)
    wait(p,'JSON.parse(localStorage.bikeservice_public_v1).bikes.a.km===1020')
    before=app.w1()
    assert before['bikes']['a']['history'][1]['partsCost']==63
    app.base=Path(os.environ.get('CR_BUILD',root/'public'))
    p.reload()
    app.ready('blocked')
    ride(p)
    p.wait_for_timeout(300)
    assert app.w1()==before
    p.set_viewport_size({'width':320,'height':844})
    p.click('#moreBtn')
    assert '+ · r-' in p.inner_text('#crConflict') and '1020 km' in p.inner_text('#crConflict')
    assert p.eval_on_selector('#crConflict','e=>e.scrollWidth<=e.clientWidth+1')
    for name in ['W1','W2']:
        with p.expect_download() as save:p.click('#cr'+name)
        saved=json.loads(save.value.path().read_text())
        if name=='W1':assert saved==before
        else:assert saved['payload']['copy']['payload']['model']==prior['model']
    p.click('#crAccept')
    p.click('.dialogCancel')
    assert app.w1()==before and app.rev()==0
    p.evaluate("""()=>{const put=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function(v,k){
        if(k==='head'){this.transaction.abort();throw new DOMException('abort','AbortError')}
        return put.call(this,v,k)
      }}""")
    p.click('#crAccept')
    p.click('.dialogAccept')
    wait(p,'document.querySelector("#toast").textContent.includes("zablokowany") && !document.body.inert')
    assert app.w1()==before
    p.reload()
    app.ready('blocked')
    p.click('#moreBtn')
    p.click('#crAccept')
    p.click('.dialogAccept')
    app.ready()
    p.click('#closeMoreModal')
    assert app.w1()==before
    restored=app.w2()['model']['bikes'][0]
    old=prior['model']['bikes'][0]
    assert restored['history']['revisions'][:-1]==old['history']['revisions']
    assert restored['plans'][0]['anchors']==old['plans'][0]['anchors']
    assert restored['projection']['reading']['counters']=={'h':'1010','km':'1020000000'}
    n=app.rev()
    ride(p)
    app.changed(n)
    p.reload()
    app.ready()
    live=app.w1()['bikes']['a']
    assert live['km']==1040 and live['history'][1:]==before['bikes']['a']['history']
    app.notice()
    print('M08 confirm, abort, reload, replay, further ride PASS')
    app_state=app.w1()
    # A changed historical reading with the same ID cannot be replayed as an insertion.
    p.evaluate("""()=>{const g=JSON.parse(bsProfiles.getData());g.bikes.a.history[2].atHours=17;
                   bsProfiles.saveData(JSON.stringify(g))}""")
    p.reload()
    app.ready('blocked')
    assert not p.locator('#crAccept').count() and 'Δ' in p.text_content('#crConflict')
    assert app.w1()['bikes']['a']['history'][2]['atHours']==17
    print('ambiguous legacy correction locked PASS')
    # A separate W1 expense is safe. Changing it after preview invalidates consent.
    p.evaluate('''g=>{g.bikes.a.history.unshift({id:"c-555",kind:"cost",date:"2025-03-15",
      title:"Parts",note:"",amount:42,currency:"CHF"});bsProfiles.saveData(JSON.stringify(g))}''',app_state)
    p.reload()
    app.ready('blocked')
    p.click('#moreBtn')
    assert '42 CHF' in p.inner_text('#crConflict')
    p.click('#crAccept')
    p.evaluate('''()=>{const g=JSON.parse(bsProfiles.getData());g.bikes.a.history[0].amount=43;
                    bsProfiles.saveData(JSON.stringify(g))}''')
    p.click('.dialogAccept')
    p.get_by_text('43 CHF',exact=False).first.wait_for(state='attached')
    assert app.w1()['bikes']['a']['history'][0]['amount']==43 and app.rev()==0
    p.click('#crAccept')
    p.click('.dialogAccept')
    app.ready()
    assert app.w1()['bikes']['a']['history'][0]['amount']==43
    print('stale consent refused, W1 expense confirmed PASS')

    app.close()

def profiles(browser):
    app=App(browser)
    app.migrate()
    p=app.p
    for uid in ['A','B']:
        p.evaluate("""uid=>{bsProfiles.select(uid);bsProfiles.saveData(localStorage.bikeservice_public_v1);
                   bsSyncAccount({uid},async()=>{throw Error("offline")})}""",uid)
        app.ready('w1')
        app.migrate()
        assert app.w2()['profileId']=='uid:'+uid
        if uid=='A':service(app)
    # A partial switch must not deliver using the prior account's identity.
    p.evaluate('bsSyncHost.select("A")')
    app.ready()
    app.w2()
    assert p.evaluate("!document.body.dataset.noticeRevision")
    print('stale profile identity suppressed PASS')
    p.evaluate('bsSyncAccount({uid:"A"},async()=>{throw Error("offline")})')
    app.ready()
    app.notice()
    wait(p,'document.body.dataset.revision==="2"')
    assert app.w2()['revision']==2
    p.evaluate('bsSyncAccount(null,null)')
    wait(p,'document.body.dataset.revision==="1"')
    app.notice()
    assert app.w2()['profileId']=='guest'
    print('guest, A, B PASS')
    app.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=launch(pw)
        transfer(browser)
        conflict(browser)
        profiles(browser)

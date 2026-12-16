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
                                   'buffer':json.dumps(doc,ensure_ascii=False).encode()})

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

def transfer(browser):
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
        p.click('.dialogAccept')
        wait(p,'document.querySelector("#toast").textContent.includes("odrzucona")')
        assert app.w1()==newer and app.w2()['revision']==5
    restore(app,full)
    assert app.w1()==original and app.w2()['model']==state['model']
    restore(app)
    assert app.w1()==newer
    print('M06 full + rejection x5 + restore newer archive PASS')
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
    print('M08 138.0 ride and later cost retained, writes blocked PASS')
    app.close()

def profiles(browser):
    app=App(browser)
    app.migrate()
    p=app.p
    for uid in ['A','B']:
        p.evaluate("""uid=>{bsProfiles.select(uid);bsProfiles.saveData(localStorage.bikeservice_public_v1);
                   bsSyncHost.select(uid)}""",uid)
        app.ready('w1')
        app.migrate()
        assert app.w2()['profileId']=='uid:'+uid
        if uid=='A':service(app)
    p.evaluate('bsSyncHost.select("A")')
    wait(p,'document.body.dataset.revision==="2"')
    assert app.w2()['revision']==2
    p.evaluate('bsSyncHost.select(null)')
    wait(p,'document.body.dataset.revision==="1"')
    assert app.w2()['profileId']=='guest'
    print('guest, A, B PASS')
    app.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=launch(pw)
        transfer(browser)
        conflict(browser)
        profiles(browser)

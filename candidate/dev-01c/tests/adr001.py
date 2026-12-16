"""ADR-001. Chromium offline. No real account, Firebase project or cloud transport."""
import hashlib
import json
import sys
import uuid
from copy import deepcopy
from cr_browser import App,garage,launch,origin,policy,sync_playwright
from local_history_browser import service,ride
from local_service_core import wait,transfer,conflict

def compact(doc):
    return json.dumps(doc,ensure_ascii=False,separators=(',',':')).encode()

def sha(raw):
    return hashlib.sha256(raw).hexdigest()

def menu(p):
    if not p.is_visible('#moreModal.open'):p.click('#moreBtn')

def export(app):
    p=app.p
    menu(p)
    with p.expect_download() as save:p.click('#crExport')
    raw=save.value.path().read_bytes()
    receipt=p.input_value('#adrReceipt')
    with p.expect_download() as proof:p.click('#adrSave')
    assert proof.value.path().read_text()==receipt
    prefix,schema,key,digest=receipt.split(':')
    assert prefix=='BS-W2' and schema=='2' and uuid.UUID(key).version==4
    assert key==json.loads(raw)['payload']['exportId'] and sha(raw)==digest
    assert receipt.encode() not in raw
    p.click('#closeMoreModal')
    return raw,receipt

def begin(p,raw,receipt=None):
    if receipt is not None:
        menu(p)
        if not p.is_visible('#adrInput'):p.click('#adrRestore summary')
        p.fill('#adrInput',receipt)
    p.eval_on_selector('#adrMessage','e=>e.textContent=""')
    p.set_input_files('#adrFile' if receipt is not None else '#importFile',
        {'name':'test.json','mimeType':'application/json','buffer':raw})

def accept(p):
    with p.expect_navigation():p.click('.dialogAccept')

def message(p,part):
    wait(p,'document.querySelector("#adrMessage").textContent.includes('+json.dumps(part)+')')
    assert not p.locator('#bikeDialog').count()

def source(browser):
    data=deepcopy(garage)
    a=data['bikes']['a']
    a['equipment']['tire']={'type':'Tubeless','model':'Original'}
    for key in ['tire','milk']:
        a['services'].append(dict(id='cfg-'+key,name=key,days=30,lastDate='2025-03-10',lastHours=90))
    app=App(browser,data=data)
    app.migrate()
    p=app.p
    p.click('#replaceComponentBtn')
    p.check('[data-replace=tire]')
    p.fill('#model_tire','W2')
    p.select_option('#replace-method-tire','Samodzielnie')
    p.fill('#replace-parts-tire','17')
    p.click('#bikeModalForm [type=submit]')
    p.click('.dialogAccept')
    app.changed(1)
    service(app)
    key=app.w1()['bikes']['a']['history'][0]['id']
    p.click('[data-view=history]')
    p.click(f'#historyList [data-entry-edit="{key}"]')
    p.fill('#svcModalNote','original')
    p.check('#crConfirm')
    p.click('#serviceModalForm [type=submit]')
    app.changed(3)
    raw,receipt=export(app)
    app.ctx.grant_permissions(["clipboard-read","clipboard-write"],origin=origin)
    menu(p)
    p.click("#adrCopy")
    assert p.evaluate("navigator.clipboard.readText()")==receipt
    p.click("#closeMoreModal")
    assert export(app)[1]!=receipt
    print('T01 bytes, separate download, unique ID PASS')
    return app,raw,receipt

def recovery(browser):
    original,raw,receipt=source(browser)
    expected=original.w2()
    service(original)
    original.changed(4)
    begin(original.p,raw)
    accept(original.p)
    original.ready()
    assert original.w2()['model']==expected['model']
    original.close()
    print('T04 local receipt PASS')
    app=App(browser)
    p=app.p
    p.evaluate('localStorage.removeItem("bikeservice_public_v1")')
    p.reload()
    app.ready('w1')
    assert app.w1() is None and app.w2() is None
    begin(p,raw,receipt)
    assert 'Gość' in p.inner_text('#bikeDialog') and 'Ridge Enduro' in p.inner_text('#bikeDialog')
    p.click('.dialogCancel')
    assert app.w1() is None and app.w2() is None
    print('T12 cancel PASS')
    for _ in range(2):
        begin(p,raw,receipt)
        accept(p)
        app.ready()
        app.notice()
        state=app.w2()
        for k in ['model','records','garage','revision','profileId']:assert state[k]==expected[k],k
        assert app.w1()==json.loads(expected['garage'])
    print('T02 T03 T15 T19 empty guest, double restore, exact history and projection PASS')
    app.close()
    target=App(browser)
    p=target.p
    before=target.w1()
    wrong=json.loads(raw)
    wrong['payload']['current']['prefs']['bikeservice_language_v1']='it'
    wrong['sha256']=sha(compact(wrong['payload']))
    for test,data,proof,hint in [
        ('T05',raw+b' ',receipt,'SHA-256'),
        ('T06',compact(wrong),receipt,'SHA-256'),
        ('T07',raw,None,'pochodzenia'),
        ('T07',raw,'','Wklej'),
        ('T08',raw,receipt.replace(receipt.split(':')[2],str(uuid.uuid4())),'identyfikator'),
        ('T09',raw,receipt.replace(':2:',':3:'),'schematu')]:
        begin(p,data,proof)
        message(p,hint)
        assert before==target.w1() and target.w2() is None
        print(test,'rejected PASS')
    # Even a byte-matching synthetic fixture must pass structural/replay checks.
    for field in ['schema','revision','projection','embedded']:
        doc=json.loads(raw)
        if field=='schema':doc['payload']['schema']=3
        elif field=='embedded':doc['receipt']=receipt
        else:
            copy=doc['payload']['copy']
            if field=='revision':copy['payload']['revision']+=2
            else:copy['payload']['model']['bikes'][0]['projection']['reading']['counters']['h']='0'
            copy['sha256']=sha(compact(copy['payload']))
        doc['sha256']=sha(compact(doc['payload']))
        data=compact(doc)
        begin(p,data,receipt.rsplit(':',1)[0]+':'+sha(data))
        message(p,'schematu' if field=='schema' else 'odrzucona')
        assert target.w1()==before
    begin(p,raw,receipt)
    p.locator('#bikeDialog').wait_for()
    p.evaluate('''()=>{const g=JSON.parse(bsProfiles.getData());g.bikes.a.name='Changed';bsProfiles.saveData(JSON.stringify(g))}''')
    p.click('.dialogAccept')
    message(p,'Przerwano')
    assert target.w1()['bikes']['a']['name']=='Changed'
    print('T17 stale destination + invalid projections PASS')
    target.close()

def faults(browser):
    app=App(browser)
    app.migrate()
    ride(app.p)
    app.changed(1)
    raw,receipt=export(app)
    expected=app.w1()
    app.close()
    for stop in ['swap','prefs','garage','head','cancel']:
        target=App(browser)
        p=target.p
        before=target.w1()
        begin(p,raw,receipt)
        p.locator('#bikeDialog').wait_for()
        p.evaluate("""stop=>{
          for(const method of ['put','add']){
            const write=IDBObjectStore.prototype[method];
            IDBObjectStore.prototype[method]=function(v,k){
              if(k===stop){this.transaction.abort();throw new DOMException('abort','AbortError')}
              return write.call(this,v,k)
            }
          }
          const put=Storage.prototype.setItem;
          Storage.prototype.setItem=function(k,v){
            if(k===({prefs:'bikeservice_regional_v1',garage:'bikeservice_public_v1'})[stop])
              throw new DOMException('quota','QuotaExceededError');
            return put.call(this,k,v);
          }
        }""","head" if stop=="cancel" else stop)
        p.click('.dialogAccept')
        target.ready('blocked')
        p.reload()
        if stop=='swap':
            target.ready('w1')
            assert target.w1()==before and target.w2() is None
        elif stop=='cancel':
            target.ready('blocked')
            menu(p)
            p.click('#adrCancel')
            accept(p)
            target.ready('w1')
            assert target.w1()==before and target.w2() is None
        else:
            target.ready('blocked')
            menu(p)
            p.click('#crRecover')
            accept(p)
            target.ready()
            assert target.w1()==expected
            menu(p)
            p.click('#crUndo')
            accept(p)
            target.ready('w1')
            assert target.w1()==before and target.w2() is None
        print('T13 T14',stop,'PASS')
        target.close()

class Simulated(App):
    # Test-only SDK stand-in inside the account closure. No hook in the application.
    def route(self,r):
        if r.request.url==origin:
            html=(self.base/'index.html').read_text()
            marker='let user = null;'
            assert html.count(marker)==1
            html=html.replace(marker,marker+"""
              window.simulate=(name,subject=name)=>{
                user={uid:name,isAnonymous:false,getIdTokenResult:async()=>({
                    claims:{sub:subject},expirationTime:new Date(Date.now()+60000).toISOString()})};
                session={currentUser:()=>user};
                window.remoteCalls=0;
                window.bsSyncAccount(user,async()=>{window.remoteCalls++;throw Error('unexpected remote access')});
              };
            """)
            return r.fulfill(body=html,content_type='text/html',headers={'Content-Security-Policy':policy})
        return super().route(r)

def account(app,name,subject=None):
    app.p.evaluate("""([name,sub])=>{
      const key='bikeservice_profile_v2:'+name;
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({data:localStorage.bikeservice_public_v1,
        prefs:{},sync:{enabled:false,base:{}}}));
      simulate(name,sub)
    }""",[name,subject or name])
    app.ready('w1')

def auth(browser):
    app=Simulated(browser)
    account(app,'A')
    app.migrate()
    ride(app.p)
    app.changed(1)
    raw,receipt=export(app)
    expected=app.w1()
    app.close()
    dest=Simulated(browser)
    p=dest.p
    begin(p,raw,receipt)
    message(p,'Inny profil')
    print('T11 guest denied account PASS')
    p.click('#closeMoreModal')
    account(dest,'B')
    begin(p,raw,receipt)
    message(p,'Inny profil')
    account(dest,'A','B')
    begin(p,raw,receipt)
    message(p,'Inny profil')
    print('T10 wrong UID or SDK subject denied PASS (simulation)')
    p.reload()
    dest.ready('w1')
    p.evaluate('localStorage.removeItem("bikeservice_profile_v2:A")')
    p.evaluate('simulate("A")')
    dest.ready('w1')
    before=dest.w1()
    begin(p,raw,receipt)
    p.locator('#bikeDialog').wait_for()
    account(dest,'B')
    assert dest.w1()==garage and dest.w2() is None
    p.evaluate('simulate("A")')
    dest.ready('w1')
    assert dest.w1()==before and dest.w2() is None
    print('T16 switched account PASS (simulation)')
    begin(p,raw,receipt)
    accept(p)
    dest.ready('w1')
    p.evaluate('simulate("A")')
    dest.ready()
    assert dest.w1()==expected
    # Deliberately simulate a second tab enabling sync and a newer remote base.
    p.evaluate("""()=>{
      bsProfiles.change(next=>{next.sync.enabled=true;next.sync.base={newer:{rev:999}}});
      Object.defineProperty(navigator,'onLine',{value:true});
      document.getElementById('syncNow').dispatchEvent(new Event('click'));
      window.dispatchEvent(new Event('online'));
    }""")
    p.wait_for_timeout(300)
    assert p.evaluate("remoteCalls===0 && localStorage['bikeservice_recovery_hold:uid:A']==='1'")
    assert dest.w1()==expected
    print('T18 W1 cloud hold PASS (simulation)')
    dest.close()

def layout(browser):
    for lang in ['pl','en','de','fr','it','es','cs']:
        app=App(browser,lang)
        app.migrate()
        p=app.p
        export(app)
        menu(p)
        p.click('#adrRestore summary')
        p.click('#adrVerify')
        assert p.inner_text('#adrMessage')
        assert p.evaluate("""async()=>{const {labels,label}=await import('/service-core/editor-text.mjs');
          return Object.keys(labels).every(k=>labels[k].split('|').length===7 && label(k)?.trim())}""")
        for w in [320,340,360,375,390,412,430]:
            p.set_viewport_size({'width':w,'height':844})
            assert p.eval_on_selector('#adrMessage',"""async node=>{
              const {label}=await import('/service-core/editor-text.mjs');
              const text=node.textContent;
              for(const k of ['badHash','badId','schema','owner','missing','stale','interrupted','receipt']){
                node.textContent=label(k);
                if (node.scrollWidth>node.clientWidth+1)return false;
              }
              node.textContent=text;
              return true;
            }"""),(lang,w)
            assert p.eval_on_selector('#adrPanel',"""e=>e.scrollWidth<=e.clientWidth+1 &&
              e.closest('.modal-box').scrollWidth<=e.closest('.modal-box').clientWidth+1 &&
              [...e.querySelectorAll('button,textarea,summary')].filter(x=>!x.hidden).every(x=>x.offsetHeight>=44)"""),(lang,w)
        app.close()
        print('T22',lang,'7 widths PASS')

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=launch(pw)
        tests=dict(recovery=recovery,faults=faults,auth=auth,layout=layout,transfer=transfer,conflict=conflict)
        for name in sys.argv[1:] or tests:tests[name](browser)
        browser.close()

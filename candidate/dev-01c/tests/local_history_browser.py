"""C-R.3 integration against the actual B forms and IndexedDB."""
from cr_browser import App, launch, sync_playwright


def service(app,back=False):
    p=app.p
    n=app.rev()
    p.click('[data-view=service]')
    p.click('[data-done=fork]')
    if back:
        p.fill('#svcModalDate','2025-05-01')
        assert not p.input_value('#crKm') and not p.input_value('#svcModalHours')
        p.fill('#svcModalHours','97')
    p.click('[data-method=Samodzielnie]')
    p.fill('#svcPartsCost','12' if back else '20')
    assert not p.locator('#serviceModalForm').evaluate('f=>f.checkValidity()')
    p.check('#crConfirm')
    p.click('#serviceModalForm [type=submit]')
    app.changed(n)


def ride(p):
    p.click('[data-view=ride]')
    p.fill('#rideKm','20')
    p.fill('#rideHours','1')
    p.click('#rideForm [type=submit]')


def rule(app,metric,value,kind='add',mode='ALL'):
    p=app.p
    n=app.rev()
    p.click('[data-view=service]')
    p.click('[data-instruction=fork]')
    p.click('#scPreviewTitle')
    p.select_option('#scMetric',metric)
    p.select_option('#scKind',kind)
    p.select_option('#scMode',mode)
    p.fill('#scValue',value)
    assert app.rev()==n
    p.click('#crSave')
    p.click('.dialogAccept')
    app.changed(n)


def test(browser):
    app=App(browser)
    p=app.p
    app.migrate()
    nearest=p.inner_text('.garage-next-title strong')
    status=p.inner_text('.garage-next-title span')
    p.click('[data-view=service]')
    assert p.locator('[data-guide]').filter(has_text=nearest).first.locator('.svc-badge').first.inner_text()==status
    p.click('[data-view=garage]')
    app.shot('garage')
    service(app)
    b=lambda:app.w1()['bikes']['a']
    model=lambda:app.w2()['model']['bikes'][0]
    entry=b()['history'][0]
    key=entry['id']
    event=model()['history']['revisions'][-1]
    assert event['counters']=={'h':'1000','km':'1000000000'} and event['scopes'][0]['confirmed']
    assert event['cost']=={'amount':'20.00','currency':'PLN'} and entry['atHours']==100
    assert event['date']==entry['date'] and entry['currency']=='PLN'
    service(app,True)
    older=b()['history'][0]
    assert model()['history']['revisions'][-1]['counters']=={'h':'970','km':None}
    assert b()['services'][0]['lastEventId']==key
    p.click('[data-view=history]')
    assert '— km' in p.inner_text('#historyList')
    app.shot('history')
    p.click(f'#historyList [data-entry-edit="{key}"]')
    p.fill('#svcModalNote','Lyrik')
    p.check('#crConfirm')
    p.click('#serviceModalForm [type=submit]')
    app.changed(3)
    assert model()['history']['revisions'][-1]['note']=='Lyrik'
    with p.expect_download() as file:
        p.click('#moreBtn')
        p.click('#crExport')
    import json
    exported=json.loads(file.value.path().read_text())['payload']['current']
    assert [x['partsCost'] for x in json.loads(exported['data'])['bikes']['a']['history'][:2]]==[20,12]
    p.click('#closeMoreModal')
    p.click('[data-view=costs]')
    anchors=model()['plans'][0]['anchors']
    p.click(f'[data-cost-only=true][data-entry-delete="{key}"]')
    p.click('.dialogAccept')
    app.changed(4)
    assert b()['history'][0]['costRemoved'] and anchors==model()['plans'][0]['anchors']
    p.click('[data-view=history]')
    p.click(f'#historyList [data-entry-delete="{older["id"]}"]')
    p.click('.dialogAccept')
    app.changed(5)
    assert b()['services'][0]['lastEventId']==key
    print('H01 H07 H14 + correction, cost removal and deletion PASS')
    n=app.rev()
    ride(p)
    app.changed(n)
    assert b()['km']==1020 and b()['hours']==101,(b()['km'],b()['hours'],b()['history'][0])
    ride_id=b()['history'][0]['id']
    p.click('[data-view=history]')
    p.click(f'[data-edit-ride="{ride_id}"]')
    p.fill('#editRideKm','23')
    p.click('#editRideForm [type=submit]')
    app.changed(n+1)
    assert b()['km']==1023
    p.click(f'[data-delete-ride="{ride_id}"]')
    p.click('.dialogAccept')
    app.changed(n+2)
    assert b()['km']==1000 and b()['hours']==100
    p.click('[data-view=garage]')
    p.click('[data-bike=b]')
    app.changed(n+3)
    assert app.w1()['activeBike']=='b'
    p.click('[data-bike=a]')
    app.changed(n+4)
    print('ride CRUD + switching PASS')
    rule(app,'km','150')
    p.click('[data-view=service]')
    app.shot('schedule')
    plan=lambda:model()['plans'][0]
    assert plan()['plan']['override']['mode']=='ALL' and 'km' in plan()['byUnit']
    rule(app,'km','')
    assert 'km' not in plan()['byUnit'] and plan()['anchors']==anchors
    rule(app,'h','30','replace')
    rule(app,'d','20')
    rule(app,'month','3')
    rule(app,'km','100',mode='ANY')
    assert set(plan()['byUnit'])=={'h','d','month','km'} and b()['services'][0]['hours']==30
    p.reload()
    app.ready()
    assert len(plan()['byUnit'])==4 and plan()['plan']['override']['mode']=='ANY'
    print('U06, h/km/d/month, ALL/ANY, restart PASS')
    app.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        test(launch(pw))

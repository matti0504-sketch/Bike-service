from cr_browser import App,garage,launch,sync_playwright,legacy
from local_history_browser import rule,ride,service
from copy import deepcopy
from datetime import datetime,timedelta
from zoneinfo import ZoneInfo
import os
from pathlib import Path

site=Path(os.environ['CR_BUILD'])
with sync_playwright() as pw:
    browser=launch(pw)
    d=deepcopy(garage)
    d['bikes'].pop('b')
    a=d['bikes']['a']
    a['services']=a['services'][:1]
    s=a['services'][0]
    s.update(hours=10,annual=False,lastHours=None)
    app=App(browser,data=d)
    assert app.p.inner_text('.service-overview-item.ok strong:visible')=='0'
    assert app.p.locator('.sc-overview-missing:visible').count()
    print('E07 unknown excluded from green garage')
    app.close()
    s.update(lastHours=90,hours=10,annual=True)
    for mode in ['ALL','ANY','calendar']:
        if mode=='ANY':s.update(hours=50,annual=False)
        if mode=='calendar':
            yesterday=(datetime.now(ZoneInfo('Europe/Warsaw')).date()-timedelta(days=1)).isoformat()
            s.update(hours=11,annual=False,lastDate=yesterday)
            a['history'][1]['date']=yesterday
        app=App(browser,data=d)
        app.migrate()
        p=app.p
        if mode=='calendar':rule(app,'d','1')
        else:rule(app,'km','20',mode=mode)
        def badge():
            p.click('[data-view=service]')
            return p.locator('[data-guide=fork] .svc-badge').first.get_attribute('class').split()[-1]
        def add():
            n=app.rev()
            ride(p)
            app.changed(n)
        if mode=='calendar':
            print('P03 ALL yesterday +1d before ride',badge())
            add()
            print('P03 after ride',badge())
        elif mode=='ALL':
            # h is already due and calendar overdue. Reach the km condition then exceed all.
            add()
            assert badge()=='due'
            add()
            assert badge()=='danger'
            print('E06 rendered ALL due then overdue')
        else:
            add()
            assert badge()=='due'
            p.click('[data-view=garage]')
            assert p.inner_text('.service-overview-item.due strong:visible')=='1'
            print('P01 garage and schedule due on km')
            key=app.w1()['bikes']['a']['history'][0]['id']
            def anchor():return app.w2()['model']['bikes'][0]['plans'][0]['plan']['cycleAnchorId']
            old=anchor()
            for v in ['10','20']:
                n=app.rev()
                p.click('[data-view=history]')
                p.click(f'[data-edit-ride="{key}"]')
                p.fill('#editRideKm',v)
                p.click('#editRideForm [type=submit]')
                app.changed(n)
                assert anchor()==old
                print('P05',v,badge())
            service(app)
            assert anchor()!=old
            print('P05 new service changes cycle')
        app.close()
    guard='if (!cr || cr.active || cr.blocked) {finish?.(false);return;}'
    assert guard in (site/'index.html').read_text()
    print('P01 P03 P05 P11 no dispatch for active W2. W1 worker probes separate.')
    print('P07 legacy accepts unknown schema without version gate', 'schema' not in (legacy/'service-notice-worker.js').read_text())
    browser.close()

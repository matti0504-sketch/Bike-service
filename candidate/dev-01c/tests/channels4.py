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
    original=App.route
    def spy(self,r):
        if r.request.url.endswith('/service-notices.js'):
            return r.fulfill(content_type='text/javascript',body=(site/'service-notices.js').read_text()+"""
              window.trace=[];
              const actual=window.bsServiceNotices;
              window.bsServiceNotices={...actual,local(snapshot,now){
                const fresh=actual.local(snapshot,now);
                trace.push({snapshot,fresh,phase:bsReminderPlan.current(snapshot.items[0],now)});
                return fresh;
              }};
            """)
        return original(self,r)
    App.route=spy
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
        def sample():
            rev=app.rev()
            for _ in range(150):
                value=p.evaluate("window.trace?.at(-1)")
                if value and value['snapshot']['revision']==rev:return value
                p.wait_for_timeout(50)
            raise AssertionError((rev,value,p.evaluate("document.body.dataset.noticeRevision")))
        def phase(expected):
            latest=sample()
            assert latest['phase']==expected,(mode,latest)
            assert latest['snapshot']['background']==False
            return latest['snapshot']['items'][0]['cycle']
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
            phase(1)
            print('P03 ALL yesterday +1d before ride',badge())
            add()
            phase(2)
            assert p.evaluate('trace.flatMap(t=>t.fresh).filter(x=>x.phase===2).length')==1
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
            cycle=phase(2)
            assert p.evaluate('trace.flatMap(t=>t.fresh).filter(x=>x.phase===2).length')==1 and sample()['snapshot']['items'][0]['reasons']==['km']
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
                assert phase(1 if v=='10' else 2)==cycle and not sample()['fresh']
                assert p.evaluate('trace.flatMap(t=>t.fresh).filter(x=>x.phase===2).length')==1
                print('P05',v,badge())
            service(app)
            assert anchor()!=old
            assert sample()['snapshot']['items'][0]['cycle']!=cycle
            print('P05 new service changes cycle')
        app.close()
    print('P01 P03 P05 local delivery, W2 external traffic disabled')
    browser.close()

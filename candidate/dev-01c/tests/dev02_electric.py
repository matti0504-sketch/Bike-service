from cr_browser import App,garage,launch,sync_playwright
from copy import deepcopy
d=deepcopy(garage)
with sync_playwright() as pw:
    browser=launch(pw)
    app=App(browser,data=d)
    p=app.p
    app.migrate()
    for k in ['a','b']:
        p.click('[data-view=garage]')
        p.click('[data-edit-bike='+k+']')
        p.locator('#bikeModalForm').wait_for()
        assert app.w1()['activeBike']==k
        expected=int(d['bikes'][k]['electric'])
        assert int(p.is_checked('#editElectric'))==expected
        assert p.locator('#interval-motor').count()==p.locator('#interval-battery').count()==expected
        print(k,'electric',p.is_checked('#editElectric'),'motor,battery',p.locator('#interval-motor').count(),p.locator('#interval-battery').count())
        p.reload()
        app.ready()
    app.close()
    browser.close()

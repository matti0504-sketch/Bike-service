from cr_browser import App,garage,launch,sync_playwright
from copy import deepcopy
d=deepcopy(garage)
a=d['bikes']['a']
a['equipment']={'fork':dict(type='Amortyzowany',model='RockShox ZEB 2024'),'shock':dict(type='Brak',model='')}
a['services'].append(dict(id='cfg-fork-full',name='Full',lastHours=90,lastDate='2025-03-10',hours=200))
with sync_playwright() as pw:
    browser=launch(pw)
    app=App(browser,data=d)
    p=app.p
    app.migrate()
    def report():
        w1=next(s for s in app.w1()['bikes']['a']['services'] if s['id']=='cfg-fork-full')
        item=next(i for i in app.w2()['model']['bikes'][0]['plans'] if i['plan']['planId']=='cfg-fork-full')
        print(app.rev(),app.w1()['bikes']['a']['equipment']['fork']['model'],w1['hours'],item['plan']['conditions'],item['plan'].get('override'),item['plan']['revision'],item['anchors'])
        return w1['hours'], int(item['plan']['conditions'][0]['interval'])/10
    h1,h2=report()
    p.click('[data-view=garage]')
    p.click('[data-edit-bike=a]')
    p.select_option('#brand_fork','FOX')
    p.select_option('#family_fork','36')
    p.fill('#detail_fork','2024')
    print('preview',p.input_value('#interval-fork-full'))
    n=app.rev()
    p.click('#bikeModalForm [type=submit]')
    app.changed(n)
    h1,h2=report()
    p.reload()
    app.ready()
    h1,h2=report()
    app.close()
    browser.close()
    assert h1==h2, f"model change after restart: W1={h1} h W2={h2} h"

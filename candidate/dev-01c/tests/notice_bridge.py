"""Existing worker on the same origin. Real IDB + postMessage, no push service."""
import json,os,threading,sys
from datetime import datetime,timedelta
from zoneinfo import ZoneInfo
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from copy import deepcopy
import cr_browser as cr
from local_history_browser import rule,ride,service

site=Path(os.environ['CR_BUILD'])
class WorkerHost(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self):
        if self.path not in ['/','/service-notice-worker.js','/reminder-plan.js']:
            return self.send_error(404)
        self.send_response(200)
        self.send_header('Content-Type','text/html' if self.path=='/' else 'text/javascript')
        self.end_headers()
        self.wfile.write(b'<title>Bootstrap</title>' if self.path=='/' else (site/self.path[1:]).read_bytes())

server=ThreadingHTTPServer(('127.0.0.1',0),WorkerHost)
threading.Thread(target=server.serve_forever,daemon=True).start()
cr.origin='http://127.0.0.1:%s/'%server.server_port
with cr.sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),
        args=['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
    ctx=browser.new_context(permissions=['notifications'],locale='pl-PL',timezone_id='Europe/Warsaw')
    p=ctx.new_page()
    p.goto(cr.origin)
    p.evaluate("async()=>{await navigator.serviceWorker.register('./service-notice-worker.js');await navigator.serviceWorker.ready}")
    worker=ctx.service_workers[0]
    worker.evaluate("""()=>{
        globalThis.calls=[];globalThis.network=0
        self.fetch=async()=>{network++;throw Error('external request')}
        self.registration.showNotification=async(_,x)=>calls.push(x)
    }""")
    data=deepcopy(cr.garage)
    del data['bikes']['b']
    a=data['bikes']['a']
    a['services']=a['services'][:1]
    a['services'][0]['annual']=False
    calendar='calendar' in sys.argv
    if calendar:
        date=(datetime.now(ZoneInfo('Europe/Warsaw')).date()-timedelta(days=1)).isoformat()
        a['services'][0].update(hours=11,lastDate=date)
        a['history'][1]['date']=date
    p.evaluate("""data=>{
        localStorage.bikeservice_language_v1='pl'
        localStorage.bikeservice_public_v1=JSON.stringify(data)
        localStorage['bikeservice_recovery_hold:guest']='1'
    }""",data)
    ctx.set_offline(True)
    app=cr.App.__new__(cr.App)
    app.ctx,app.p,app.base,app.errors=ctx,p,site,[]
    ctx.route('**/*',app.route)
    p.on('pageerror',lambda e:app.errors.append(str(e)))
    p.set_default_timeout(20000)
    p.reload()
    app.ready('w1')
    app.migrate()
    def check(count):
        assert app.w2()['revision']==app.rev()
        v=worker.evaluate("async()=>await store('localVersion')")
        assert v and v['revision']==app.rev(),v
        print('revision',app.rev(),'display count',worker.evaluate('calls.length'),'enabled',v['enabled'])
        assert worker.evaluate('calls.length')==count
        assert worker.evaluate("async()=>!(await store('snapshot')).enabled && network===0")
        assert p.evaluate("!navigator.onLine && localStorage['bikeservice_recovery_hold:guest']==='1'")
    check(0)
    if calendar:
        rule(app,'d','1',mode='ALL')
        check(0)
        ride(p)
        app.changed(2)
        check(1)
        assert worker.evaluate("async()=>Object.values(await store('seen')).some(x=>x.phase===2)")
        print('P03 calendar due alone suppressed, then one due after ride. Hold retained, network 0. Mock display only.')
    else:
        rule(app,'km','20',mode='ANY')
        check(0)
        ride(p)
        app.changed(2)
        check(1)
        key=app.w1()['bikes']['a']['history'][0]['id']
        for value in ['10','20']:
            n=app.rev()
            p.click('[data-view=history]')
            p.click(f'[data-edit-ride="{key}"]')
            p.fill('#editRideKm',value)
            p.click('#editRideForm [type=submit]')
            app.changed(n)
            check(1)
        service(app)
        check(1)
        print('P01 P05 real page -> installed worker. Due, no repeated due after two edits, new cycle. Hold retained, network 0. Mock display only.')
    app.close()
    browser.close()
server.shutdown()

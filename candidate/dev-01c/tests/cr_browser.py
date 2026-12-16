import json
import mimetypes
import os
import subprocess
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
legacy = (root / '../../recovery/dev-01b/historical/138.0/public').resolve()
origin = 'http://127.0.0.1:8765/'
policy = ("default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; "
          "style-src 'self' 'unsafe-inline'; connect-src 'self'; worker-src 'none'; "
          "form-action 'none'; object-src 'none'; frame-src 'none'")
garage = json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {fixture} from './tests/storage_fixture.mjs';console.log(fixture().data)"], cwd=root))
a = garage['bikes']['a']
a.update(name='Ridge Enduro', hours=100, km=1000)
del a['photo']
a['services'][0].update(lastHours=90,name='RockShox Lyrik')
a['services'][1].update(lastHours=90,name='Napęd')
a['history'][1]['atHours']=90
garage['bikes']['b']['name']='Alpine XC'

def launch(pw):
    return pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),
        args=['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND'])

class App:
    def __init__(self,browser,lang='pl',locale='pl-PL',data=garage):
        self.base=Path(os.environ.get('CR_BUILD',root/'public'))
        self.errors=[]
        self.ctx=browser.new_context(offline=True,service_workers='block',locale=locale,
            timezone_id='Europe/Warsaw',viewport={'width':390,'height':844})
        self.ctx.route('**/*',self.route)
        self.ctx.add_init_script("""if(!localStorage.boot){
          localStorage.boot='1';localStorage.bikeservice_language_v1=%s;
          localStorage.bikeservice_regional_v1='{"currency":"PLN","distance":"km"}';
          localStorage.bikeservice_public_v1=%s;
        }"""%(json.dumps(lang),json.dumps(json.dumps(data))))
        self.p=p=self.ctx.new_page()
        p.set_default_timeout(15000)
        p.on('pageerror',lambda e:self.errors.append(str(e)))
        p.goto(origin)
        self.ready('w1')
        assert not p.evaluate('navigator.onLine')
    def route(self,r):
        req=r.request
        if not req.url.startswith(origin) or req.method!='GET':return r.abort()
        path=(self.base/(urlsplit(req.url).path[1:] or 'index.html')).resolve()
        if not path.is_relative_to(self.base) or not path.is_file():return r.abort()
        r.fulfill(path=path,content_type=mimetypes.guess_type(path)[0],headers={'Content-Security-Policy':policy})
    def ready(self,state='w2'):
        self.p.locator(f'body[data-service-core=ready][data-storage={state}]').wait_for()
        assert not self.errors,self.errors
    def notice(self):
        self.p.wait_for_function('()=>document.body.dataset.noticeRevision===document.body.dataset.revision')
    def migrate(self):
        p=self.p
        p.click('#moreBtn')
        p.click('#crStart')
        p.click('.dialogAccept')
        self.ready()
        self.notice()
        p.click('#closeMoreModal')
    def rev(self):
        return int(self.p.get_attribute('body','data-revision'))
    def changed(self,n):
        self.p.wait_for_function('n=>Number(document.body.dataset.revision)>n && !document.body.inert',arg=n)
        assert not self.errors,self.errors
        self.notice()
    def w1(self):
        return self.p.evaluate('JSON.parse(bsProfiles.getData())')
    def w2(self):
        return self.p.evaluate("""async()=> (await import('/service-core/storage-local.mjs'))
            .localStore(bsProfiles.uid,()=>bsProfiles.uid).read()""")
    def shot(self,name):
        if os.getenv('CAPTURE'):
            if name=='garage':self.p.wait_for_timeout(4100)
            (root/'screens').mkdir(exist_ok=True)
            self.p.wait_for_timeout(400)
            self.p.screenshot(path=root/'screens'/(name+'.png'))
    def close(self):
        self.ctx.close()
        assert not self.errors,self.errors

"""Use native CDP without Playwright's focus emulation. Disposable loopback profile."""
import os, json, threading, tempfile, subprocess, time
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from websockets.sync.client import connect

class Host(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self):
        if self.path not in ['/','/reminder-plan.js','/service-notice-worker.js']:
            return self.send_error(404)
        self.send_response(200)
        self.send_header('Content-Type','text/html' if self.path=='/' else 'text/javascript')
        self.end_headers()
        self.wfile.write(b'<title>Local test</title>' if self.path=='/' else
            (Path(os.environ['CR_BUILD'])/self.path[1:]).read_bytes())

server=ThreadingHTTPServer(('127.0.0.1',0),Host)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with tempfile.TemporaryDirectory() as profile:
    chrome=subprocess.Popen([os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),'--headless','--no-sandbox',
        '--no-first-run','--disable-background-networking','--no-proxy-server',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--user-data-dir='+profile,
        '--remote-debugging-port=0',url],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        info=Path(profile)/'DevToolsActivePort'
        for _ in range(120):
            if info.exists():break
            time.sleep(.1)
        port,path=info.read_text().splitlines()
        ws=connect('ws://127.0.0.1:'+port+path)
        def call(method,session=None,**params):
            msg=dict(id=1,method=method,params=params)
            if session:msg['sessionId']=session
            ws.send(json.dumps(msg))
            while True:
                out=json.loads(ws.recv(timeout=10))
                if out.get('id')==1:return out['result']
        def attach(kind):
            for _ in range(80):
                for t in call('Target.getTargets')['targetInfos']:
                    if t['type']==kind and t['url'].startswith(url):
                        return call('Target.attachToTarget',targetId=t['targetId'],flatten=True)['sessionId']
                time.sleep(.1)
            raise AssertionError(kind)
        def run(session,js):
            result=call('Runtime.evaluate',session,expression=js,returnByValue=True,awaitPromise=True)
            assert 'exceptionDetails' not in result,result
            return result['result'].get('value')
        page=attach('page')
        run(page,"navigator.serviceWorker.register('/service-notice-worker.js').then(()=>navigator.serviceWorker.ready).then(()=>true)")
        sw=attach('service_worker')
        run(sw,"self.calls=0;self.registration.showNotification=async()=>calls++;self.fetch=()=>{throw Error('offline')};true")
        call('Target.createTarget',url='about:blank',background=False,newWindow=False)
        time.sleep(.4)
        print('visibility',run(page,'document.visibilityState'))
        assert run(page,'document.hidden')
        assert run(page,"""(async()=>{
          for(const sequence of [1,2,3]){
            const snapshot={schema:2,engine:1,profile:'guest',epoch:1,sequence,revision:sequence,
              generation:'initial',background:false,enabled:true,phases:['soon','due','late'],
              items:[{bike:'a',service:'s',cycle:'c',allowed:[true,true,true],timeline:[{at:1,phase:sequence===1?0:2}]}]};
            const c=new MessageChannel();
            const r=new Promise(resolve=>c.port1.onmessage=e=>resolve(e.data.value));
            navigator.serviceWorker.controller.postMessage({type:'notice-local',snapshot},[c.port2]);
            if(!await r || !document.hidden)return false;
          }
          return true;
        })()""")
        assert run(sw,'calls')==1
        print('02 hidden tab, synthetic local W2 messages 0/2/2, one intercepted display')
        ws.close()
    finally:
        chrome.terminate()
        chrome.wait(timeout=10)
        server.shutdown()

"""Read approved public app assets only. No credentials, JS execution or redirects."""
import urllib.request as u,urllib.error,hashlib,re,json,base64,datetime
from pathlib import Path
class NoRedirect(u.HTTPRedirectHandler):
    def redirect_request(self,*args):return None
def get(host,path):
    try:
        with u.build_opener(NoRedirect).open('https://'+host+path,timeout=12) as res:
            data=res.read(8000000)
            print(host,path,res.status,len(data),hashlib.sha256(data).hexdigest())
            return data.decode('utf8','replace')
    except Exception as e:print(host,path,'BLOCKED',getattr(e,'code',type(e).__name__),type(getattr(e,'reason',None)).__name__)
def inspect(label,s):
    if not s:return
    print(label,'projectId',sorted(set(re.findall(r'''projectId["']?\s*:\s*["'](bikeservice-test|bikeservice-a9794)["']''',s))),
          'SDK',sorted(set(re.findall(r'firebasejs/([0-9.]+)/',s))),
          'push-config.js', 'push-config.js' in s,'init.json','/__/firebase/init.json' in s,
          'inline config','bikeServiceFirebaseConfig' in s)
    print('known scheduler', 'bikeservice-push-test.matti0504.workers.dev/schedule' in s,'hasAuthDomainTest','bikeservice-test.firebaseapp.com' in s)
    k=re.search(r'''publicKey["']?\s*:\s*["']([\w-]{87})["']''',s)
    if k:
        raw=base64.urlsafe_b64decode(k[1]+'=')
        print('public VAPID uncompressed',len(raw)==65 and raw[0]==4,'sha256',hashlib.sha256(raw).hexdigest())
print(datetime.datetime.now(datetime.timezone.utc).isoformat())
for label in ['../../index.html','public/index.html','public/push-config.js']:
    inspect(label,Path(label).read_text())
for h in ['bikeservice-test.firebaseapp.com','bike-service-olive.vercel.app']:
    s=get(h,'/')
    inspect(h,s)
    if s and re.search(r'''src=["'](?:\.?/)?push-config\.js["']''',s):
        inspect('push config',get(h,'/push-config.js'))

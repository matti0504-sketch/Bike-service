"""One disposable demo emulator, no ADC, no production URLs. Requires Java 21 and local emulator JAR."""
import base64, json, os, socket, subprocess, time, tempfile, http.client
from pathlib import Path
from difflib import unified_diff

here=Path(__file__).resolve().parent
rules=(here/'../../../recovery/dev-01b/historical/136.1/firestore.rules').read_text()
deny="""    // Emulator only. No W2 collection in the approved cloud contract.
    match /users/{uid}/w2/{document=**} { allow read, write: if false; }
"""
pos=rules.index('    match /{document=**}')
draft=rules[:pos]+deny+rules[pos:]
print(''.join(unified_diff(rules.splitlines(True),draft.splitlines(True),'136.1/firestore.rules','local-only/deny-w2.rules')))
jar=os.environ.get('FIRESTORE_EMULATOR_JAR')
if not jar or not Path(jar).is_file():
    print('BLOCKED: local FIRESTORE_EMULATOR_JAR unavailable. No emulator tests executed.')
    raise SystemExit(77)
project='demo-bikeservice-04e'
root='projects/'+project+'/databases/(default)/documents/users/synthetic-04e/'
host='127.0.0.1'
def encode(value):
    return base64.urlsafe_b64encode(json.dumps(value).encode()).decode().rstrip('=')
def check(port,uid,path,expected,write=None):
    now=int(time.time())
    headers={'Content-Type':'application/json'}
    if uid:
        claims=dict(sub=uid,user_id=uid,iat=now,exp=now+3600,aud=project,auth_time=now,
                    iss='https://securetoken.google.com/'+project,firebase={'sign_in_provider':'custom'})
        headers['Authorization']='Bearer '+encode({'alg':'none','typ':'JWT'})+'.'+encode(claims)+'.'
    conn=http.client.HTTPConnection(host,port,timeout=10)
    if write is None:
        conn.request('GET','/v1/'+root+path,headers=headers)
    else:
        body={'writes':[{'update':{'name':root+path,'fields':write},
              'updateTransforms':[{'fieldPath':'updatedAt','setToServerValue':'REQUEST_TIME'}]}]}
        conn.request('POST','/v1/projects/'+project+'/databases/(default)/documents:commit',json.dumps(body),headers)
    response=conn.getresponse()
    response.read()
    conn.close()
    assert response.status==expected,(path,response.status,expected)
    print('write' if write else 'read',path,expected)
for name,text in [('baseline',rules),('draft',draft)]:
    with tempfile.TemporaryDirectory() as work:
        rulefile=Path(work)/'firestore.rules'
        rulefile.write_text(text)
        with socket.socket() as sock:
            sock.bind((host,0))
            port=sock.getsockname()[1]
        proc=subprocess.Popen(['java','-jar',str(Path(jar).resolve()),'--host',host,'--port',str(port),
             '--project_id',project,'--rules',str(rulefile)],cwd=work,env={'PATH':os.environ['PATH'],'HOME':work},
             stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        try:
            for _ in range(120):
                if proc.poll() is not None:raise RuntimeError('emulator failed to start')
                try:
                    with socket.create_connection((host,port),timeout=.3):break
                except OSError:time.sleep(.25)
            else:raise TimeoutError('loopback')
            owner='synthetic-04e'
            key='syncRecords/setting!!system'
            fields={'kind':{'stringValue':'setting'},'bike':{'stringValue':''},'item':{'stringValue':'system'},
                    'rev':{'integerValue':'1'},'deleted':{'booleanValue':False},
                    'data':{'mapValue':{'fields':{'value':{'booleanValue':True}}}}}
            check(port,owner,key,200,fields)
            check(port,owner,key,200)
            check(port,owner,key,403,fields)
            check(port,'foreign',key,403)
            check(port,None,key,403)
            check(port,owner,key,403,dict(fields,rev={'integerValue':'2'},generation={'stringValue':'g'}))
            check(port,owner,'w2/state',403,fields)
            check(port,owner,'w2/state',403)
            print(name,'OK')
        finally:
            proc.terminate()
            proc.wait(timeout=15)

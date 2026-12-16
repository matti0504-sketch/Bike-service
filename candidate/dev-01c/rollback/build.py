"""ADR-002. Build a derivative without writing to the archived input."""
from pathlib import Path
import hashlib, re, sys, zipfile

root=Path(__file__).resolve().parent
legacy=root/'../../../recovery/dev-01b/historical/138.0/public'
files={p.name:p.read_bytes() for p in legacy.iterdir() if p.name not in
       ('service-notices.js','service-notice-worker.js','push-config.js','manifest.webmanifest')}
html=files.pop('index.html').decode()
html,n=re.subn(r'(<script[^>]*id="bikeServiceFirebaseConfig"[^>]*>).*?(</script>)',r'\1{}\2',html,flags=re.S)
assert n==1
html=re.sub(r'<link[^>]*https://fonts[.][^>]*>', '', html)
policy="default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'none'; worker-src 'self'; form-action 'none'; object-src 'none'; frame-src 'none'"
for old,new in [
    ('<head>',f'<head><meta http-equiv="Content-Security-Policy" content="{policy}">'),
    ('<script src="./push-config.js"></script>','<script src="/transition.js"></script>'),
    ('<script src="./service-notices.js"></script>',''),
    ('<script>','<script type="text/plain" data-original>'),
    ('if (!uid) localStorage.setItem(garageKey, value);','if (!uid) saveRB(value);'),
    ('set(name, value) { if (!uid)','set(name, value) { liveRB(); if (!uid)'),
    ('select(value) { uid = value;', 'select(value) { requireRB(!value); uid = value;'),
    ('</body>','<script src="/runtime.js"></script></body>')]:
    assert old in html,old
    html=html.replace(old,new)
files['rollback.html']=re.sub(r'<link[^>]*manifest[^>]*>','',html).encode()
for name in ['transition.js','gate.js']:
    files[name]=(root.parent/'public'/name).read_bytes()
for name in ['index.html','runtime.js','rb-worker.js','compatibility.json','README.md','test.py']:
    files[name]=(root/name).read_bytes()
files['SHA256SUMS']=''.join(hashlib.sha256(files[f]).hexdigest()+'  '+f+'\n' for f in sorted(files)).encode()
with zipfile.ZipFile(sys.argv[1],'x') as out:
    for name in sorted(files):
        info=zipfile.ZipInfo(name)
        info.external_attr=0o100644<<16
        out.writestr(info,files[name])
print(len(files),hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest())

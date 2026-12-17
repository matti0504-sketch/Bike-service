"""Read-only inventory. Run in source worktree with parent archive and clean builds."""
from pathlib import Path
import subprocess,hashlib,zipfile,sys,csv
root=Path(__file__).resolve().parents[3]
base='39b1dc81f76379eb0c38a7189b16e8aa157c0154'
recovery='88209f70fe2075e09d3e255c5612ac458d8705ac'
def git(*a):return subprocess.check_output(['git',*a],cwd=root)
def sha(b):return hashlib.sha256(b).hexdigest()
writer=csv.writer(sys.stdout,lineterminator='\n')
writer.writerow(['source','path','bytes','sha256','gitBlob'])
def row(src,path,data,blob=''):
    writer.writerow([src,path,len(data),sha(data),blob])
for ref,prefix in [(recovery,'recovery/dev-01b/historical/'),(base,'candidate/dev-01c/')]:
    for path in git('ls-tree','-r','--name-only',ref,'--',prefix).decode().splitlines():
        rel=path[len(prefix):]
        if ref==recovery and not rel.startswith(('136.1/firestore.rules','137.0/','138.0/')):continue
        if ref==base and not rel.startswith(('public/','rollback/','DEV-04-raport.md')):continue
        name=Path(path).name
        if not (name in ['worker.mjs','schema.sql','firestore.rules','index.html','push-config.js','service-notices.js',
           'service-notice-worker.js','reminder-plan.js','notification-policy.mjs','DEV-04-raport.md'] or
           name.startswith('wrangler') or rel.startswith('rollback/')):continue
        data=git('show',ref+':'+path)
        assert data==(root/path).read_bytes()
        row(ref,path,data,git('rev-parse',ref+':'+path).decode().strip())
parent=Path(sys.argv[1])
assert sha(parent.read_bytes())=='91488cdc408f19a8650306e9e6ad43f9fd6e86e0b2e6fee3f3d13a66531b439e'
row('input',parent.name,parent.read_bytes())
with zipfile.ZipFile(parent) as z:
    assert z.testzip() is None
    entries=z.read('SHA256SUMS').decode().splitlines()
    assert len(entries)==len(set(z.namelist()))-1==347
    for line in entries:
        digest,path=line.split('  ',1)
        data=z.read(path)
        assert sha(data)==digest
        if path.startswith(('candidate/','recovery/')):assert data==git('show',base+':'+path)
    for path,build in [('build/BikeService-DEV-04-WIP.zip','app1.zip'),('build/BikeService-138-RB1.zip','rb1.zip')]:
        data=z.read(path)
        assert data==(Path(sys.argv[2])/build).read_bytes()
        row(parent.name,path,data)
        with zipfile.ZipFile(Path(sys.argv[2])/build) as sub:
            assert sub.testzip() is None
            for name in sorted(sub.namelist()):row(path,name,sub.read(name))

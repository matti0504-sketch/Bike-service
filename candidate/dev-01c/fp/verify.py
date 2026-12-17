from pathlib import Path
import zipfile,subprocess,hashlib,sys
def git(*a):return subprocess.check_output(['git',*a])
def sha(b):return hashlib.sha256(b).hexdigest()
rev='75701d40b233f3792d0cf574288e9f695235bbdd'
assert git('rev-parse',rev+'^').strip()==b'57c810c8f5f870b213aae46b45f6c713c03f6862'
assert git('rev-parse',rev+'^^').strip()==b'c9495b0504bb42a34b0f05d8c049b886110e6b62'
pre,app=map(Path,sys.argv[1:])
assert sha(pre.read_bytes())=='3f964130a355e4d6e29c699cd62d8c4b4ca608251357f4e4066d9dd4086e842f'
assert sha(app.read_bytes())=='d1101e348aced83e31ac50e07e7850a7e841a1c948d17efbcc165e247608d1d4'
with zipfile.ZipFile(app) as z:assert sha(z.read('build/BikeService-138-RB1.zip'))=='d2b4fdbf56ce4f84b26e523ce967cd28f7a85f69d291eeaa32ff1f8cc1bd915e'
with zipfile.ZipFile(pre) as z:
 assert z.testzip() is None and len(z.namelist())==len(set(z.namelist()))
 manifest={l[66:]:l[:64] for l in z.read('SHA256SUMS').decode().splitlines()}
 assert set(manifest)==set(z.namelist())-{'SHA256SUMS'}
 for f,h in manifest.items():
  b=z.read(f)
  assert sha(b)==h
  if f=='CHECKPOINT.txt':assert rev.encode() in b
  else:assert git('cat-file','blob',rev+':'+f)==b
 print('PRE',rev,'Git blobs equal',len(manifest)-1,'checkpoint + manifest validated, total',len(z.namelist()),'CRC PASS, R2.1 and RB1 hashes PASS')

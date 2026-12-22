"""Validate the completed local evidence. No live operations."""
from pathlib import Path
import json,hashlib
from collections import Counter
import csv
root=Path(__file__).parent
logs=root/'logs'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
raw=(logs/'local.log').read_text()
assert 'remote' not in raw and raw.count('rollback after')==5 and raw.count('refused drift')==4
assert sha(logs/'device.json') in raw
data=json.loads((logs/'device.json').read_text())
assert len(data['cols'])==11 and len(data['idx'])==4 and len(data['data'])==3
for i,r in enumerate(data['data'],1):
 assert r==dict(id=f'lab-{i}',token_hash=f'dummy-{i}',endpoint=f'https://test.invalid/{i}',due=None if i==1 else 10,next_try=None if i==1 else 11,touched=12,epoch=0,revision=0,op_hash=None,lease=None,expired=0)
assert 'in-batch barrier PASS' in raw
gate=(logs/'gate.log').read_text().splitlines()
assert len(gate)==43 and all(l.endswith('PASS') for l in gate)
print('local gate lines',len(gate),'device export verified',sha(logs/'device.json'))
print('REMOTE STOP • no cloud receipt inferred')
for p in sorted(logs.iterdir()):
 if p.is_file():print(sha(p),p.name)

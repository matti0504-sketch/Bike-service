"""Run from candidate/dev-01c. In a release ZIP use the frozen criteria digest."""
import csv,hashlib,io,json,subprocess
from collections import Counter
from pathlib import Path
import sys
release=json.loads(Path('RELEASE.json').read_text())
rows=list(csv.reader(open('matrix.csv')))[1:]
assert len(rows)==len(set(r[0] for r in rows))==87
immutable=[r[:8] for r in rows]
assert hashlib.sha256(json.dumps(immutable,ensure_ascii=False).encode()).hexdigest()==release['criteria_sha256']
if '--git' in sys.argv:
    git=subprocess.check_output(['git','show',release['input']+':candidate/dev-01c/matrix.csv']).decode()
    assert immutable==[r[:8] for r in list(csv.reader(io.StringIO(git)))[1:]]
for row in rows:
    assert len(row)==17 and all(row[:16]),row[0]
    assert row[11]==release['tested'] and row[12]==release['build_sha256']
    assert bool(row[16])==(row[8]=='BLOCKED')
    for f in row[10].split(' '):
        assert Path(f).is_file() and Path(f).stat().st_size>0,f
    assert row[8] in ('PASS','FAIL','BLOCKED')
counts=Counter(r[8] for r in rows)
assert sum(counts.values())==87 and counts==release['matrix']
print('87 unique, columns 1-8 preserved, evidence and blockers checked',dict(counts))
for f in ['adr001','local_service_core','node','mount','storage_browser','offline','cr_integration','browser_i18n','local_history_browser','worker4','views4','channels4','catalog4','notice_bridge','notice_calendar']:
    log=Path('evidence/'+f+'.log').read_text()
    assert log and 'Traceback' not in log and 'FAIL' not in log,f
    if f=='node':assert 'ℹ pass 73' in log and 'ℹ fail 0' in log
    if f=='adr001':assert all(f'T{i:02}' in log for i in [*range(1,20),22]) and log.count('T22 ')==7
    if f=='local_service_core':assert all(k in log for k in ['M05','M06','M07','M08','guest, A, B'])
    if f=='channels4':assert 'P05 new service' in log and 'P03 after ride due' in log
    if f=='worker4':assert 'P08 repeated interruption' in log and 'P07 real rollback' in log and 'P11 legacy and W2 timelines' in log
    if f=='views4':assert log.count('6 x 7 PASS')==7
    if f=='browser_i18n':assert log.count('2 x 7 layouts PASS')==7
print('ADR T01–19 and T22 + T20/21 via transfer and conflict, 7 languages')
if release.get('phase')=='C-R.4B':
    import re
    log=Path('evidence/adr002.log').read_text()
    assert 'Traceback' not in log and 'FAIL' not in log and 'JS error' not in log
    assert sorted(re.findall(r'^RB(\d\d) PASS ',log,re.M))==[f'{i:02}' for i in range(1,21)]
    assert release['rollback']['P07-R']=='PASS'
    assert [r[0] for r in rows if r[8]=='FAIL']==['P07']
    assert 'unknown payload enabled True' in Path('evidence/worker4.log').read_text()
    assert 'M08 confirm, abort, reload, replay, further ride PASS' in Path('evidence/local_service_core.log').read_text()
    for priority in ['P0','P1']:
        print(priority,dict(Counter(r[8] for r in rows if r[3]==priority)))
    print('RB01–20 PASS separately, historical P07 FAIL')

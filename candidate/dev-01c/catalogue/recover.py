"""Run from candidate/dev-01c in the source Git clone."""
import hashlib, json, re, subprocess
from pathlib import Path
def git(*args):
    return subprocess.check_output(['git','-C','../..',*args])
refs=['7acc4d8','c19ad86','360b4e4','88209f7']
versions=git('log','7acc4d8','--format=%H','-G','componentCatalog','--','index.html').decode().split()
rows=[]
for ref in refs+versions:
    commit=git('rev-parse',ref).decode().strip()
    for path in git('ls-tree','-r','--name-only',commit).decode().splitlines():
        if not path.endswith('index.html'):continue
        data=git('show',commit+':'+path)
        m=re.search(rb'const componentCatalog\s*=\s*(\{[^;]*\});',data)
        if not m:continue
        raw=m[1]
        h=hashlib.sha256(raw).hexdigest()
        file='catalogue/raw/'+h+'.json'
        Path(file).write_bytes(raw)
        rows.append(dict(commit=commit,path=path,sha256=hashlib.sha256(data).hexdigest(),extract=file,
                         sha256Extract=h,status='recovered',type='family labels',count=sum(len(v.split('|')) for d in json.loads(raw).values() for v in d.values())))
assert any('138.0' in r['path'] for r in rows)
quality=[]
for f in ['issue-worklist','quality-overlay','quality-report']:
    path='recovery/dev-01b/quality-a/'+f+'.json'
    rev=git('rev-parse','88209f7').decode().strip()
    raw=git('show',rev+':'+path)
    assert Path('../../'+path).read_bytes()==raw
    quality.append(dict(commit=rev,path=path,version='3.1 Quality A',sha256=hashlib.sha256(raw).hexdigest(),
                        type=f,count=1 if f=='quality-report' else len(json.loads(raw)),status='research_only'))
missing=['BikeService-DEV-01B-Recovery.zip rev4','BikeService-139.2-Master-v1.5-manifest.json','BikeService-139.2-Master-v1.5.json','BikeService-139.2-RockShox-v0.4.xlsx','Master 3.1','Master 3.0 Final','R48','R49','R22','BikeService-139.2-Master-3.0-RC1-Codex.zip','Review Checkpoint']
Path('DEV-03-rejestr-zrodel.json').write_text(json.dumps(dict(sources=rows,quality=quality,missing=missing,expectedOnly={'v1.5':dict(sha256='583fb994f6ec2b5866e954f0a6bdcc2fa995d5255e30459ada4183706e0bcfa1',bytes=2673011,activationAllowed=False,status='research_only'),'rev4':'6d906582efbf8aab84ea9ce6793ec9f6ca8c201a8921e1badbfbfaee46512e4b'}),indent=2)+'\n')
Path('DEV-03-brakujace-materialy.md').write_text('''# DEV-03A • zakres odzyskania

Sprawdzono gałęzie GitHub, historię componentCatalog, pliki robocze, archiwa i załączniki. r49-catalog-integration = main 7acc4d8. RC1 ma wpis w SHA256SUMS przekazanym przy DEV-01B. Nie znaleziono bajtów tego archiwum. Nazwy poniżej oznaczają materiały do dostarczenia przez właściciela danych, bez wnioskowania o ich zawartości. v1.5 pozostaje badawczy nawet po dostarczeniu. Dodatkowo potrzebne są dokumenty źródłowe i formalne zatwierdzenia. Rejestr JSON podaje ścieżki, rewizje Git, SHA plików i wyciągów. Liczymy pozycje słownika wyboru, bez przypisywania im statusu wariantów. Archiwum DEV-02 Final zweryfikowane SHA-256 3976fb77fee9043cf5c4040e60dcd2cbefbcd0513c505d23cf44fbbcbd926aeb.

'''+'\n'.join('- '+x for x in missing)+'\n')
print(len(rows),'snapshots',set(r['count'] for r in rows))

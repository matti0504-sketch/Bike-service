"""Offline equality checks on reviewed public metadata, never a deployment permit."""
import json,sys
from pathlib import Path
target=json.loads(Path(__file__).with_name('target.json').read_text())
def check(obj):
    errors=[k for k,v in target.items() if k!='go' and (type(obj.get(k))!=type(v) or obj.get(k)!=v)]
    if set(obj)!=set(target)-{'go'}:errors.append('field set')
    if errors:raise ValueError(', '.join(errors))
if __name__=='__main__':
    if sys.argv[1:]==['--self-test']:
        fixture={k:v for k,v in target.items() if k!='go'}
        check(fixture)
        for k in fixture:
            try:check({**fixture,k:None})
            except ValueError:continue
            raise RuntimeError(k)
        print('offline metadata comparison: exact synthetic match and',len(fixture),'negative controls PASS')
    else:
        check(json.loads(Path(sys.argv[1]).read_text()))
        print('Metadata match only. Deployment STOP pending separate authorization and evidence.')

"""Offline gate. Never submits a management request. No credentials."""
import hashlib,json,time,re,sys,uuid
from pathlib import Path
target=json.loads((Path(__file__).parent/'../pre3b/target.json').read_text())
limits={'records':100,'reads':10000,'writes':1000,'calls':200,'bytes':10000000}
def check(ok):
 if not ok: raise ValueError('STOP')
def digest(x):
 return hashlib.sha256(json.dumps(x,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()
def valid(x):
 return isinstance(x,str) and str(uuid.UUID(x))==x and uuid.UUID(x).version==4
def inventory(data):
 # Canonical sanitized input, no arbitrary environment or record fields.
 check(set(data)=={'account','active','bindings','crons','database','databases','workers','permissions','routes','firebase','vercel','subscriptions','secretNames'})
 check(re.fullmatch('[a-f0-9]{32}',data['account']))
 check(data['active']==target['active'] and data['database']==target['database_id'])
 for k,v in data.items():check(v and isinstance(v,(list,str)))
 check(target['database_id'] in data['databases'] and target['worker'] in data['workers'])
 check([target['worker'],'NOTICE_DB',target['database_id']] in data['bindings'])
 return {k:digest(sorted(v,key=digest) if isinstance(v,list) else v) for k,v in data.items()}
def gate(x,action,approval,now=None):
 now=time.time() if now is None else now
 check(action in ['create-db','create-worker','run','remove-worker','remove-db','revoke'])
 before=x['before'];inventory(before)
 check(x['plan'] in ('Free','Paid') and type(x['costUSD']) is int and x['costUSD']==0)
 check(type(x['start']) is int and x['start']<=now<x['start']+23*3600)
 check(type(x['observed']) is int and 0<=now-x['observed']<=300)
 for k in ['permissionsChecked','privateInvocation','cleanup','budgetReserved','exclusive','noOtherTraffic','planVerified','independentReview']:
  check(x[k] is True)
 check(x['stop'] is False)
 for k,n in limits.items():
  a,b,c=(x[p][k] for p in ['used','reserve','available'])
  check(all(type(q) is int and q>=0 for q in (a,b,c)) and 0<b<=c and a+b<=n)
 check(x['permissions'] in [[],['temporary-lab-only']])
 run=x['run'];check(valid(run))
 name='dev-04-lab-'+run
 check(name not in before['workers'] and name not in x['existingNames'])
 ids=[before['account'],run,name]
 if action!='create-db':
  db=x['database'];check(valid(db) and db not in before['databases'] and db!=target['database_id'])
  check(x['receipt']==[before['account'],name,db,run] and x['marker']==[run,db])
  ids.append(db)
 if action in ('run','remove-worker','remove-db','revoke'):
  version=x['version'];check(valid(version) and version not in [target['active'],target['previous']])
  check(x['workerReceipt']==[before['account'],name,version,db,run])
  check(x['bindings']==[['LAB_DB',db]] and all(x[k]==[] for k in ('cron','routes','secrets','otherBindings')))
  check(x['public'] is False and x['preview'] is False)
  ids.append(version)
 if action.startswith('remove') or action=='revoke':
  check(x['drained'] is True and x['evidenceVerified'] is True and x['exportVerified'] is True)
  if action!='remove-worker':check(x['workerAbsent'] is True)
  if action=='revoke':check(x['databaseAbsent'] is True and x['permissions']==['temporary-lab-only'] and valid(x['permissionId']));ids.append(x['permissionId'])
 check(approval==[action,*ids])
 return {'action':action,'reviewed':digest(ids),'input':digest(x),'remoteEnabled':False}
if __name__=='__main__':
 try:
  if len(sys.argv)==1:print('REMOTE STOP • no action')
  elif sys.argv[1]=='inventory':print(json.dumps(inventory(json.loads(Path(sys.argv[2]).read_text())),sort_keys=True))
  elif sys.argv[1]=='compare':
   a,b=[inventory(json.loads(Path(p).read_text())) for p in sys.argv[2:]]
   print('metadata differences',sorted(k for k in a if a[k]!=b[k]));check(a==b)
  else:print(json.dumps(gate(json.loads(Path(sys.argv[2]).read_text()),sys.argv[1],json.loads(Path(sys.argv[3]).read_text()))))
 except Exception:sys.exit('STOP • missing or invalid evidence')

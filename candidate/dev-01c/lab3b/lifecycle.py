"""Operator request compiler. Local receipts ONLY. No Cloudflare client."""
from gate import gate,digest,check,inventory
from pathlib import Path
import json,sys,hashlib
actions=['create-db','create-worker','run','remove-worker','remove-db','revoke']
def request(x,approval,action,prior,now=None):
 receipt=gate(x,action,approval,now)
 run=x['run'];name='dev-04-lab-'+run
 stage=actions.index(action)
 check(len(prior)==stage)
 for i,r in enumerate(prior):
  check(r['action']==actions[i] and r['run']==run and r['baseline']==inventory(x['before']))
  check(r['chain']==digest(prior[:i]))
  if i>0:check(r['database']==x['database'])
  if i>1:check(r['version']==x['version'])
 receipt.update(run=run,chain=digest(prior),baseline=inventory(x['before']))
 if stage>0:receipt.update(database=x['database'])
 if stage>1:receipt.update(version=x['version'])
 if action=='create-db':
  receipt.update(plan={'name':name,'count':1,'verifyEmptyBeforeMarker':True})
 elif action=='create-worker':
  receipt.update(plan={'name':name,'workers_dev':False,'preview_urls':False,'routes':[],'triggers':{'crons':[]},'d1_databases':[{'binding':'LAB_DB','database_name':name,'database_id':x['database']}]})
 elif action=='run':
  receipt.update(plan={'mode':'private-binding-only','cron':False,'maxima':x['reserve']})
 else:
  check(x['used']['calls']>0)
  check(len(x['exportSHA'])==64 and all(c in '0123456789abcdef' for c in x['exportSHA']))
  receipt.update(exportSHA=x['exportSHA'],plan={'verifyAgainImmediately':True,'identity':approval[1:]})
 return receipt
if __name__=='__main__':
 if len(sys.argv)==1:sys.exit(0)
 try:
  _,act,observed,consent,directory=sys.argv
  out=Path(directory)
  check(out.is_dir() and not (out/'STOP').exists() and not (out.stat().st_mode & 0o077))
  load=lambda p:json.loads(Path(p).read_text())
  x=load(observed)
  prior=[load(out/(a+'.json')) for a in actions[:actions.index(act)]]
  if actions.index(act)>=3:
   check(hashlib.sha256((out/'export.json').read_bytes()).hexdigest()==x['exportSHA'])
  result=request(x,load(consent),act,prior)
  with (out/(act+'.json')).open('x') as f:json.dump(result,f,sort_keys=True)
  print('OFFLINE REVIEW ONLY',act,digest(result))
 except Exception:sys.exit('STOP • no action authorized')

from gate import *
from copy import deepcopy
uid=lambda:str(uuid.uuid4())
run,db,v=uid(),uid(),uid()
name='dev-04-lab-'+run
acc='0'*32
before=dict(account=acc,active=target['active'],bindings=[[target['worker'],'NOTICE_DB',target['database_id']]],crons=['5min'],database=target['database_id'],databases=[target['database_id']],workers=[target['worker']],permissions=['baseline'],routes=['baseline'],firebase='synthetic',vercel='synthetic',subscriptions='scope',secretNames='names')
x=dict(before=before,plan='Free',costUSD=0,start=0,observed=100,permissionsChecked=True,privateInvocation=True,cleanup=True,budgetReserved=True,exclusive=True,noOtherTraffic=True,planVerified=True,independentReview=True,stop=False,used=dict.fromkeys(limits,0),reserve=limits,available=limits,permissions=['temporary-lab-only'],run=run,existingNames=[],database=db,receipt=[acc,name,db,run],marker=[run,db],version=v,workerReceipt=[acc,name,v,db,run],bindings=[['LAB_DB',db]],cron=[],routes=[],secrets=[],otherBindings=[],public=False,preview=False,drained=True,evidenceVerified=True,exportVerified=True,workerAbsent=True,databaseAbsent=True,permissionId=uid())
def approve(a):
 return [a,acc,run,name]+([] if a=='create-db' else [db])+([] if a.startswith('create') else [v])+([x['permissionId']] if a=='revoke' else [])
for a in ['create-db','create-worker','run','remove-worker','remove-db','revoke']:
 check(gate(x,a,approve(a),100)['remoteEnabled'] is False)
 print('offline receipt',a,'PASS')
def deny(y,a='run',auth=None):
 try:gate(y,a,approve(a) if auth is None else auth,100)
 except ValueError:return
 raise AssertionError('unsafe receipt')
for k,val in dict(stop=True,plan='unknown',costUSD=1,observed=-300,start=-86400,privateInvocation=False,permissionsChecked=False,cleanup=False,planVerified=False,independentReview=False,noOtherTraffic=False,bindings=[['LAB_DB',target['database_id']]],database=target['database_id'],marker=[],receipt=[],workerReceipt=[],public=True,preview=True,cron=['x'],routes=['x'],secrets=['x'],otherBindings=['x'],existingNames=[name],version=target['active'],permissions=['x','y']).items():
 deny({**x,k:val});print('reject',k,'PASS')
for k in limits:
 deny({**x,'used':{**x['used'],k:1}});print('reject over',k,'PASS')
for k in ['drained','workerAbsent','evidenceVerified','exportVerified']:
 deny({**x,k:False},'remove-db');print('reject cleanup',k,'PASS')
deny(x,'remove-worker',['remove-worker',name]);deny(x,'revoke',approve('remove-db'))
check(inventory(before)!=inventory({**before,'routes':['changed']}))
print('reject name only, wrong action and detect route drift PASS')
from lifecycle import request,actions
history=[]
for act in actions:
 if act=='remove-worker':
  x['used']['calls']=1;x['reserve']={**limits,'calls':199};x['exportSHA']='a'*64
 history.append(request(x,approve(act),act,history,100))
print('offline lifecycle receipts PASS')
for broken in [[],history[:1],[{**history[0],'run':uid()},history[1]]]:
 try:request(x,approve('run'),'run',broken,100)
 except ValueError:continue
 raise AssertionError('unsafe stage')
print('missing or foreign receipt chain rejected PASS')

import {make,setup,read} from './lab.mjs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {transition} from '../dev04er21/transition.mjs';
import '../public/reminder-plan.js';
const source=read('worker-lab.mjs'),origin='https://demo.invalid',url=origin+'/schedule';
const hash=x=>createHash('sha256').update(x).digest('base64url');
function fixture(){
 const id=crypto.randomUUID(),token=crypto.randomUUID()+crypto.randomUUID(),endpoint='https://fcm.googleapis.com/'+crypto.randomUUID();
 const binding=hash(JSON.stringify(['guest',id,hash(token),endpoint]));
 return {id,token,endpoint,binding};
}
const a=fixture(),b=fixture(),window=crypto.randomUUID().replaceAll('-','');
const entry={id:a.id,binding:a.binding,profile:'guest'};
const config={mode:'local',window,devices:[entry]};
const options={APP_ORIGIN:origin,STOP:'off',ADR004:config};
const now=Date.now(),future=now+3600000;
const op=(revision,due=now,dev=a,epoch=1)=>({v:2,op:'set',epoch,revision,id:dev.id,endpoint:dev.endpoint,due});
const makeReq=(mf,body,dev=a,path=url)=>mf.dispatchFetch(path,{method:'PUT',headers:{Origin:origin,Authorization:'Bearer '+dev.token},body:JSON.stringify(body)});
let attempts=0,egress=0,invalid=0,respond=async()=>new Response(null,{status:503});
const outbound=()=>{egress++;return new Response(null,{status:503})};
const sink={LAB_SINK:async req=>{
 if(req.url!=='https://sink.invalid/attempt'||req.headers.has('authorization')||(await req.arrayBuffer()).byteLength!==0)invalid++;
 attempts++;return respond();
}};
const pass=(id,name)=>console.log(id,'PASS',name);
const mf=make(source,outbound,options,sink);
try{
 const db=await setup(mf),worker=await mf.getWorker();
 const tick=()=>worker.scheduled();
 const run=(q,...v)=>db.prepare(q).bind(...v).run();
 const row=d=>db.prepare('SELECT * FROM device WHERE id=?').bind(d.id).first();
 const used=async()=> (await db.prepare('SELECT used FROM fp_gate').first()).used;
 for(const d of [a,b])await run("INSERT INTO device(id,token_hash,endpoint,due,next_try,touched,epoch,revision,op_hash) VALUES(?,?,?,?,?,1,1,1,'seed')",d.id,hash(d.token),d.endpoint,now-1000,now-1000);
 const untouched=await row(b);
 const put=(body,dev)=>makeReq(mf,body,dev);
 const status=async(p,n)=>assert.equal((await p).status,n);
 await status(put(op(2)),503);
 await db.prepare(read('control.sql').split('CREATE TABLE')[1].replace(/^/,'CREATE TABLE')).run();
 await run('INSERT INTO fp_gate(slot,window_id,binding) VALUES(1,?,?)',window,a.binding);
 await tick();assert.equal(attempts,0);
 await run('UPDATE fp_gate SET enabled=1,hold=0');
 await status(put(op(2)),200);
 await tick();assert.equal(attempts,0);
 pass('A01','pair and default delivery off');
 await status(put(op(2,now,b),b),403);
 await status(put({...op(3),endpoint:b.endpoint}),403);
 await status(put({...op(3),v:undefined,enrollment:'synthetic'}),403);
 pass('A02','foreign device, redirect of endpoint and legacy rejected');
 await status(put(op(3),b),403);pass('A03','ID without paired credential denied');
 await status(makeReq(mf,{},a,origin+'/send'),404);assert.equal(attempts,0);pass('A07','no HTTP delivery route');
 await status(put({...op(3),profile:'other'}),400);
 await run('UPDATE fp_gate SET delivery=1,hold=1');
 await status(put(op(3)),403);await tick();assert.equal(attempts,0);
 pass('A18','hold denies writes and delivery');
 await run('UPDATE fp_gate SET hold=0');
 await Promise.all([tick(),tick(),tick()]);
 assert.equal(attempts,1);assert.equal(await used(),1);
 assert((await row(a)).lease);assert.deepEqual(await row(b),untouched);
 pass('A08/A09','concurrent Cron, only paired row claimed');
 await tick();assert.equal(attempts,1);
 await run('UPDATE device SET next_try=1 WHERE id=?',a.id);
 await tick();assert.equal(attempts,2);pass('A12','503 retry only after lease, charged');
 await status(put(op(5)),200);await status(put(op(4,null)),409);
 await status(put(op(5,null)),409);
 assert.equal((await (await put(op(5))).json()).result,'replay');
 pass('A13/A16','R09 late request, conflict and exact replay');
 let signal,finish;
 const entered=new Promise(r=>signal=r);
 respond=()=>new Promise(r=>{finish=r;signal()});
 const inFlight=tick();
 await Promise.race([entered,new Promise((_,reject)=>setTimeout(()=>reject(Error('sink timeout')),3000).unref())]);
 await run('UPDATE fp_gate SET enabled=0');
 await status(put(op(6)),403);
 await tick();
 finish(new Response(null,{status:204}));await inFlight;
 assert.equal(attempts,3);assert.equal((await row(a)).due,null);
 pass('S01','in-flight attempt completed after STOP, owned ACK drained');
 await run('UPDATE fp_gate SET enabled=1');
 await status(put(op(6)),200);
 await tick();assert.equal(attempts,3);assert.equal(await used(),3);
 pass('A10','fourth attempt refused, no eviction');
 const device={...a,url,owner:'guest'},intent={profile:'guest',epoch:1,generation:'g',sequence:1,url};
 const slots={device,localVersion:intent,r2:{owner:JSON.stringify([a.id,'guest',1,'g']),sequence:1,body:op(6),confirmed:true}};
 const store=async(k,...args)=>{if(!args.length)return structuredClone(slots[k]);Object.assign(slots,structuredClone({[k]:args[0],...args[1]}))};
 const dispatch=(_,x)=>put(JSON.parse(x.body));
 const tx=transition(store,dispatch);
 await tx.cancel();
 assert.equal((await row(a)).due,null);
 await status(put(op(6)),409);
 const projection={profile:'guest',epoch:2,revision:9,sequence:4,generation:'next',enabled:true,background:true,items:[{cycle:'s',allowed:[true,true,true],timeline:[{at:1,phase:0},{at:future,phase:2}]}]};
 const snap={controller:'139.1-CR4A/2/1',profile:'guest',generation:'next',hold:false,m08:true,intent:{...projection,url,projection},due:future};
 for(const extra of [{hold:true},{profile:'x'},{m08:false},{generation:'old'}]){
   const bad={...snap,...extra};await assert.rejects(tx.resume(async()=>bad,bad));assert.equal((await row(a)).due,null);
 }
 pass('A14','profile, hold, M08, generation');
 await tx.resume(async()=>snap,snap);
 await status(put(op(9)),409);
 const after=await row(a);
 assert(after.epoch===2 && after.revision===1 && after.due===future);
 assert(after.endpoint===a.endpoint && after.token_hash===hash(a.token));
 assert.deepEqual(await row(b),untouched);assert.equal(await used(),3);
 pass('A15/A17','subscriptions, protected null, ADR-003 rotation, quota survives rotation');
 assert.equal(egress,0,'egress');assert.equal(invalid,0,'invalid');
 // Same D1 and live gate, no missing-table false positive.
 await run('UPDATE fp_gate SET window_id=?,used=0',window.split('').map(c=>c==='0'?'1':'0').join(''));
 const fresh=(await db.prepare('SELECT window_id FROM fp_gate').first()).window_id;
 const conf={...config,window:fresh},allow={...options,ADR004:conf,NOTICE_DB:db,LAB_SINK:{fetch:()=>{throw Error('unexpected')}}};
 const local=(await import('./worker-lab.mjs')).default;
 const call=(env,body=op(2,now,a,2))=>local.fetch(new Request(url,{method:'PUT',headers:{Origin:origin,Authorization:'Bearer '+a.token},body:JSON.stringify(body)}),env);
 await status(call({...allow,ADR004:config}),403);
 await status(call(allow),200);
 const snapshot=await row(a);
 for(const [id,bad] of [
  ['A04',{ADR004:{...conf,devices:[]}}],
  ['A05',{ADR004:{...conf,devices:[entry,entry]}}],
  ['A05b',{ADR004:'broken'}],['A06',{ADR004:undefined}],
  ['A11',{STOP:'on'}],['A11b',{STOP:undefined}],
  ['A14b',{ADR004:{...conf,devices:[{...entry,profile:'other'}]}}]]){
  const env={...allow,...bad};
  await status(call(env,op(3,now,a,2)),503);
  let pending;local.scheduled({},env,{waitUntil(v){pending=v}});await pending;
  assert.equal(await used(),0);assert.deepEqual(await row(a),snapshot);
  pass(id,'closed with otherwise valid D1');
 }
 const stop=make(read('../pre3b/stop.mjs'),outbound);
 try{
  for(const committed of [false,true]){
   const ready=Promise.withResolvers(),release=Promise.withResolvers();
   const delayed={prepare(q){
    if(!q.startsWith('UPDATE OR IGNORE'))return db.prepare(q);
    return {bind(...args){return {async run(){
     const write=()=>db.prepare(q).bind(...args).run();
     const done=committed?await write():null;
     ready.resolve();await release.promise;
     return done||write();
    }}}};
   }};
   const inProgress=call({...allow,NOTICE_DB:delayed},op(3,future,a,2));
   await Promise.race([ready.promise,inProgress.then(()=>{throw Error('missing barrier')})]);
   await run('UPDATE fp_gate SET enabled=0');
   await status(makeReq(stop,op(4)),503);
   await (await stop.getWorker()).scheduled();
   await Promise.all([tick(),tick()]);
   release.resolve();await status(inProgress,committed?200:403);
   await status(call(allow,op(4,now,a,2)),403);
   await status(call(allow,{id:a.id,endpoint:a.endpoint,due:now}),403);
   assert.equal((await row(a)).revision,committed?3:2);
   assert.equal(await used(),0);
   pass(committed?'S03':'S02',committed?'late ACK after STOP':'precommit stopped, old tab and legacy denied');
   await run('UPDATE fp_gate SET enabled=1');
  }
 }finally{await stop.dispose()}
 assert.equal(attempts,3);assert.equal(egress+invalid,0);
}finally{await mf.dispose()}

import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import {client,input,race} from './before.mjs';
import {migrate,changes} from './migrate.mjs';
import worker,{sendDue} from './worker.mjs';
import {ordered} from './adapter.mjs';
const load=createRequire(resolve('package.json'));
const {Miniflare}=load('miniflare');
const rows=async(db,sql='SELECT * FROM device')=>(await db.prepare(sql).all()).results;
const status=async(p,n)=>{const r=await p;assert.equal(r.status,n);return r};
const now=Date.now()+3600000;
const sign=async()=>'synthetic';
test('Local D1 '+load('miniflare/package.json').version+' • Worker handler in Node, synthetic delivery',async t=>{
 const mf=new Miniflare({host:'127.0.0.1',port:0,modules:true,compatibilityDate:'2026-03-01',
   script:'export default {fetch(){return new Response(null,{status:404})}}',
   d1Databases:['NOTICE_DB','COPY'],d1Persist:false});
 try{
 const db=await mf.getD1Database('NOTICE_DB'),copy=await mf.getD1Database('COPY');
 for(const d of [db,copy])await d.exec(input.trim());
 const old=client(db,(await import('./active.mjs')).default);
 await status(old.put({...old.base,enrollment:old.env.ENROLLMENT}),204);
 const snapshot=await rows(db);
 async function restore(data){
   await copy.prepare('DELETE FROM device').run();
   for(const r of data)await copy.prepare('INSERT INTO device VALUES('+Object.keys(r).map(()=>'?').join()+')').bind(...Object.values(r)).run();
   assert.deepEqual(await rows(copy),data);
 }
 await t.test('R2-18 failed DDL batch, recovery, repeat, partial schema refusal, legacy rows and indexes',async()=>{
   await assert.rejects(db.batch([...changes.slice(0,3),changes[0]].map(q=>db.prepare(q))),/duplicate column/i);
   assert.equal((await rows(db,'PRAGMA table_info(device)')).length,6);
   await restore(snapshot);
   assert.equal(await migrate(db),true);
   assert.equal(await migrate(db),false);
   assert.deepEqual(await rows(db,'SELECT id,token_hash,endpoint,due,next_try,touched FROM device'),snapshot);
   await copy.prepare(changes[0]).run();
   await assert.rejects(migrate(copy),/schema/);
   await copy.batch(changes.slice(1).map(q=>copy.prepare(q)));
   assert.equal(await migrate(copy),false);
   await status(client(db,worker).put(old.base,old.token),204);
 });
 async function fixture(){
   const c=client(db,worker),{env,base,put}=c;
   const enroll={...base,enrollment:env.ENROLLMENT};
   await status(put(enroll),204);
   const get=async()=>db.prepare('SELECT * FROM device WHERE id=?').bind(base.id).first();
   const state=async()=> (await status(put({id:base.id,v:2,op:'state'}),200)).json();
   const rotate=(s,due=null)=>({...base,v:2,op:'rotate',previous:s.op_hash,epoch:s.epoch+1,revision:1,due});
   const set=(revision,due=now,epoch=1)=>({...base,v:2,op:'set',epoch,revision,due});
   const start=rotate(await state());
   await status(put(start),200);
   return {...c,get,state,set,rotate,start,enroll};
 }
 await t.test('R2-01..05 delayed A, concurrent writers, replay and collision',async()=>{
   const {put,set,get}=await fixture();
   await race(put,set,409,get);
   const r=await Promise.all([6,4,8,7,5].map(i=>put(set(i,now+i))));
   assert(r.every(x=>[200,409].includes(x.status)));
   const row=await get();
   assert.equal(row.revision,8);assert.equal(row.due,now+8);
   assert.equal((await (await status(put(set(8,now+8)),200)).json()).result,'replay');
   await status(put(set(8,null)),409);
   await status(put(set(7)),409);
   assert.deepEqual(await get(),row);
   await status(put(set(9,null)),200);
 });
 await t.test('R2-06..10 cancellation survives cleanup, rotation CAS, RB1 denial, W2 return, counter loss',async()=>{
   const {put,set,state,rotate,start,get,enroll,env}=await fixture();
   await status(put(set(2,null)),200);
   const stale=rotate(await state());
   await status(put(set(3,null)),200);
   await status(put(stale),409);
   await sendDue(env,now+91*86400000,async()=>assert.fail(),sign);
   assert.equal((await get()).revision,3);
   await status(put(enroll),409);
   await status(put(set(2)),409);
   const s=await state();
   const next=rotate(s,now);
   await status(put(next),200);
   await status(put(start),409);
   await status(put(set(Number.MAX_SAFE_INTEGER)),409);
   assert.equal((await (await put(next)).json()).result,'replay');
   await status(put(set(Number.MAX_SAFE_INTEGER,null,2)),200);
   await status(put(set(2**53,null,2)),400);
   await status(put(rotate(await state())),200);
   assert.equal((await get()).epoch,3);
 });
 await t.test('R2-11..12 claim, lease retry, before-send change, ABA same time, late 2xx/404/410 and expiry',async()=>{
   const {put,set,get,env,rotate,state,enroll}=await fixture();
   let n=1,calls=0;
   const save=async(due=now)=>status(put(set(++n,due)),200);
   await save();
   await sendDue(env,now,async()=>{calls++},async()=>{await save();return 'test'});
   assert.equal(calls,0);
   for(const code of [204,404,410]){
     let inner;
     await sendDue(env,now,async(_,options)=>{
       calls++;
       assert.equal(options.redirect,'error');
       await status(put({...set(++n),endpoint:enroll.endpoint+'/other'}),200);
       await save();
       await sendDue(env,now,async()=>({status:503}),sign);
       inner=await get();
       return {status:code};
     },sign);
     assert(inner?.lease);assert.deepEqual(await get(),inner);
     await save();
   }
   assert.equal(calls,3);
   let count=0;
   await Promise.all([1,2].map(()=>sendDue(env,now,async()=>{count++;throw Error('timeout')},sign)));
   assert.equal(count,1);
   const lease=(await get()).lease;
   await sendDue(env,now+900000,async()=>({status:503}),sign);
   assert.notEqual((await get()).lease,lease);
   await sendDue(env,now+1800000,async()=>({status:201}),sign);
   assert.equal((await get()).due,null);
   await status(put(set(n)),200);assert.equal((await get()).due,null);
   await save();
   for(const code of [404,410]){
     await sendDue(env,now,async()=>({status:code}),sign);
     assert.equal((await get()).expired,1);
     await status(put(enroll),409);
     const s=await state();
     await status(put(set(s.revision+1,now,s.epoch)),409);
     await status(put(rotate(s,code===410?null:now)),200);
   }
 });
 await t.test('R2-13..14 local adapter timeout, durable reservation, restart, duplicate, stale tab, hold, profile and rollback',async()=>{
   const {put,base,get,state}=await fixture();
   const url='https://local.invalid/schedule',profile='guest',generation='g';
   const intent={profile,sequence:1,generation,epoch:1,url,projection:{}};
   const slots={localVersion:intent,device:{...base,url,owner:profile}};
   const store=async(k,...v)=>v.length?(slots[k]=structuredClone(v[0])):structuredClone(slots[k]);
   const key=JSON.stringify([JSON.stringify([base.id,profile,1,generation]),1,base.endpoint,now]);
   let late,calls=0;
   const dispatch=async(_,x)=>{
     calls++;
     const write=()=>put(JSON.parse(x.body));
     if(calls===2){late=write;throw Error('timeout')}
     return write();
   };
   const send=(due,permit)=>ordered(store,dispatch,permit)(url,{body:JSON.stringify({...base,due})});
   await send(now,{key,state:await state()});
   intent.sequence++;
   await assert.rejects(send(now+1),/timeout/);
   assert.equal(slots.r2.body.revision,2);
   intent.sequence++;
   await send(now+2);
   await status(late(),409);
   await send(now+2);
   assert.equal((await get()).revision,3);
   intent.sequence--;
   await assert.rejects(send(null),/rotation/);
   intent.sequence+=2;
   intent.profile='other';await assert.rejects(send(null),/context/);
   intent.profile=profile;intent.generation='g2';await assert.rejects(send(null),/rotation/);
   intent.generation=generation;intent.projection=null;await assert.rejects(send(null),/context/);
   intent.projection={};slots.rollback=true;await assert.rejects(send(null),/context/);
   slots.rollback=false;delete slots.r2;await assert.rejects(send(null),/rotation/);
   assert.equal(calls,4);assert.equal((await get()).due,now+2);
 });
 const saved=await fixture();
 await status(saved.put(saved.set(8,null)),200);
 await t.test('R2-19 CORS, enrollment, endpoint, bearer, version, size, isolation and capacity',async()=>{
   const {put,base,set,get,token}=await fixture();
   const other=client(db,worker);
   await status(other.put(other.base),403);
   await status(other.put({...other.base,enrollment:other.env.ENROLLMENT}),204);
   await status(put(base,token,'https://other.invalid'),404);
   await status(put(base,token,undefined,'OPTIONS'),204);
   await status(put(base,token,undefined,'POST'),405);
   await status(put(set(2),'bad'),401);
   await status(other.put(set(2)),403);
   await status(put({...set(2),endpoint:other.base.endpoint}),409);
   await status(put({...base,pad:'x'.repeat(2048)}),413);
   for(const extra of [{endpoint:'https://test.invalid/p'},{due:1},{due:undefined},{v:999},{revision:-1},{id:[base.id]},{profile:'x'}])
     await status(put({...set(2),...extra}),400);
   assert.equal((await get()).revision,1);
   const n=(await rows(db)).length;
   for(let i=n;i<=50;i++){
     const x=client(db,worker);
     await status(x.put({...x.base,enrollment:x.env.ENROLLMENT}),i===50?409:204);
   }
 });
 await t.test('R2-18 restore protected rows into separate binding and reject stale request',async()=>{

   await restore(await rows(db));
   assert.equal((await rows(copy)).length,50);
   saved.env.NOTICE_DB=copy;
   await status(saved.put(saved.set(7)),409);
   await status(saved.put(saved.set(8,null)),200);
   assert.equal((await saved.state()).revision,8);
 });
 }finally{await mf.dispose()}
});

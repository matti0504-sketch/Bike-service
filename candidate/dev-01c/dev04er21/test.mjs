import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {client,input} from '../dev04er2/before.mjs';
import {migrate} from '../dev04er2/migrate.mjs';
import {sendDue} from '../dev04er2/worker.mjs';
import '../public/reminder-plan.js';
import {ordered} from '../dev04er2/adapter.mjs';
import {transition} from './transition.mjs';
const load=createRequire(resolve('package.json'));
const {Miniflare}=load('miniflare');
const url='https://local.invalid/schedule',due=Date.now()+3600000;
const intent={profile:'guest',epoch:1,generation:'g',sequence:1,revision:1,url};
intent.projection={...intent,enabled:true,background:true,items:[{cycle:'s',allowed:[true,true,true],timeline:[{at:1,phase:0},{at:due,phase:2}]}]};
const snapshot={controller:'139.1-CR4A/2/1',profile:'guest',generation:'g',hold:false,m08:true,intent,due};
const read=async()=>structuredClone(snapshot);
test('ADR-003 • local workerd + D1',async t=>{
 const mf=new Miniflare({host:'127.0.0.1',port:0,modules:true,compatibilityDate:'2026-03-01',
   script:readFileSync(new URL('../dev04er2/worker.mjs',import.meta.url),'utf8'),
   outboundService:()=>new Response(null,{status:503}),bindings:{APP_ORIGIN:'https://demo.invalid',ENROLLMENT:crypto.randomUUID()},
   d1Databases:['NOTICE_DB'],d1Persist:false});
 try{
 const db=await mf.getD1Database('NOTICE_DB');
 await db.exec(input.trim());await migrate(db);
 const api={fetch:async r=>mf.dispatchFetch(r.url,{method:r.method,headers:Object.fromEntries(r.headers),body:await r.text()})};
 const enrollment=(await mf.getBindings()).ENROLLMENT;
 async function fixture(){
   const {base,put,token,env}=client(db,api);
   const get=()=>db.prepare('SELECT * FROM device WHERE id=?').bind(base.id).first();
   const legacy={...base,enrollment};
   assert.equal((await put(legacy)).status,204);
   const state=await (await put({id:base.id,v:2,op:'state'})).json();
   const slots={device:{...base,owner:'guest',url,token},localVersion:structuredClone(intent)};
   let fault='',count=0,cut=0;
   async function store(k,...args){
     if(!args.length)return structuredClone(slots[k]);
     Object.assign(slots,structuredClone({[k]:args[0],...args[1]}));
     if(++count===cut)throw Error('restart');
   }
   const dispatch=async(_,opt)=>{
     const body=JSON.parse(opt.body);
     if(fault==='offline')throw Error('offline');
     if(fault==='409')return new Response(null,{status:409});
     const res=await put(body,opt.headers.Authorization.slice(7));
     if(body.op==='state'||!res.ok)return res;
     if(fault==='lost')throw Error('timeout');
     if(fault==='later'){
       assert.equal((await put({id:body.id,endpoint:body.endpoint,v:2,op:'set',epoch:body.epoch,due,revision:body.revision+1})).status,200);
     }
     if(['epoch','revision','op_hash','result'].includes(fault))
       return Response.json({...await res.json(),[fault]:-1});
     return res;
   };
   const owner=JSON.stringify([base.id,'guest',1,'g']);
   await ordered(store,dispatch,{state,key:JSON.stringify([owner,1,base.endpoint,due])})(url,
     {headers:{Authorization:'Bearer '+token},body:JSON.stringify({...base,due})});
   const original=await get();
   const restart=()=>transition(store,dispatch);
   return {slots,original,get,env,put,legacy,base,fail:f=>fault=f,cut:n=>{count=0;cut=n},
     cancel:()=>restart().cancel(),resume:(r=read,c=snapshot)=>restart().resume(r,c)};
 }
 await t.test('01/02 stop, ACK fields, offline, timeout, conflict, exact retry',async()=>{
   for(const failure of ['offline','409','epoch','revision','op_hash','result','lost']){
     const f=await fixture();f.fail(failure);
     await assert.rejects(f.cancel());assert.equal(f.slots.r2Transition.phase,'cancel');
     const body=f.slots.r2.body;
     f.fail('');await f.cancel();
     assert.deepEqual(body,f.slots.r2.body);assert.equal((await f.get()).due,null);
   }
   const f=await fixture();f.fail('later');
   await assert.rejects(f.cancel());assert.equal((await f.get()).due,due);
   f.fail('');await assert.rejects(f.cancel());
   const g=await fixture();await g.cancel();
   await g.put({...g.slots.r2.body,revision:3,due});
   await assert.rejects(g.cancel());await assert.rejects(g.resume());
 });
 await t.test('01/04 restart after each committed write including final state',async()=>{
   for(let i=1;i<=5;i++){
     const f=await fixture();f.cut(i);
     await assert.rejects(f.cancel(),/restart/);
     assert(f.slots.r2Transition);await f.cancel();
     assert.equal((await f.get()).revision,2);assert.equal((await f.get()).due,null);
   }
   for(let i=1;i<=4;i++){
     const f=await fixture();await f.cancel();f.cut(i);
     await assert.rejects(f.resume(),/restart/);
     if(i<4)await f.resume();else await assert.rejects(f.resume());
     assert.equal(f.slots.r2Transition,null);
     const row=await f.get();assert.equal(row.epoch,2);assert.equal(row.revision,1);assert.equal(row.due,due);
   }
 });
 await t.test('02/04 missing counter, exhaustion, profile, controller, M08, hold, consent, projection and lost rotation ACK',async()=>{
   for(const change of [s=>delete s.r2,s=>s.r2.body.revision=Number.MAX_SAFE_INTEGER,s=>s.device.owner='other']){
     const f=await fixture();change(f.slots);await assert.rejects(f.cancel());
     assert.equal(f.slots.r2Transition.phase,'stop');
   }
   const f=await fixture();await f.cancel();
   for(const patch of [{controller:'old'},{hold:true},{profile:'x'},{generation:'x'},{m08:false},{due:null}]){
     const x={...snapshot,...patch};await assert.rejects(f.resume(async()=>x,x));
   }
   await assert.rejects(f.resume(read,null));
   let n=0;await assert.rejects(f.resume(async()=>++n===1?snapshot:{...snapshot,hold:true}));
   assert.equal((await f.get()).epoch,1);
   f.fail('lost');await assert.rejects(f.resume());f.fail('');
   await f.resume();assert.equal((await f.get()).epoch,2);
   await assert.rejects(f.resume());
   assert.equal((await f.put({...f.base,v:2,op:'set',epoch:1,revision:99})).status,409);
   const g=await fixture();await g.cancel();g.fail('revision');await assert.rejects(g.resume());
   assert.equal(g.slots.r2Transition.phase,'rotate');
   g.fail('');await g.resume();
   const h=await fixture();await h.cancel();h.fail('later');
   await assert.rejects(h.resume());
   assert.equal(h.slots.r2Transition.phase,'rotate');
   assert.equal((await h.get()).revision,2);
   h.fail('');await assert.rejects(h.resume());
   const exhausted=await fixture();
   await db.prepare('UPDATE device SET epoch=? WHERE id=?').bind(Number.MAX_SAFE_INTEGER,exhausted.base.id).run();
   exhausted.slots.r2.body.epoch=Number.MAX_SAFE_INTEGER;
   await exhausted.cancel();await assert.rejects(exhausted.resume());
 });
 await t.test('03/04 Cron in flight, tokens and subscription unchanged, RB1 denial, return',async()=>{
   const f=await fixture();
   // Only the selected row is claimed. Other synthetic fixtures have later deadlines.
   await f.put({...f.base,due:due-1,v:2,epoch:1,revision:2,op:'set'});
   const g=await fixture();
   const deadline=due-1000;
   const body={...g.base,due:deadline,v:2,epoch:1,revision:2,op:'set'};
   assert.equal((await g.put(body)).status,200);
   g.slots.r2.body=body;
   let sent=0;
   await sendDue(g.env,deadline,async()=>{
     sent++;await g.cancel();
     assert.equal((await g.put(g.legacy)).status,409);
     assert.equal((await g.put(g.base)).status,409);
     await g.resume();return {status:410};
   },async()=>'synthetic');
   assert.equal(sent,1);
   const row=await g.get();
   assert.equal(row.epoch,2);assert.equal(row.due,due);
   assert(row.token_hash===g.original.token_hash && row.endpoint===g.original.endpoint);
   await assert.rejects(f.cancel());
 });
 await t.test('05 404/410, null, age, 50 retained, 51 denied without eviction',async()=>{
   const protectedRows=[];
   for(const code of [404,410]){
     const f=await fixture();
     await f.put({...f.base,due:due-code,v:2,epoch:1,revision:2,op:'set'});
     await sendDue(f.env,due-code,async()=>({status:code}),async()=>'synthetic');
     const row=await f.get();assert.equal(row.expired,1);protectedRows.push(f);
   }
   const x=await fixture();await x.cancel();protectedRows.push(x);
   await sendDue(x.env,due+365*86400000,async()=>({status:204}),async()=>'synthetic');
   const all=async()=>(await db.prepare('SELECT * FROM device ORDER BY id').all()).results;
   for(let i=(await all()).length;i<50;i++)await fixture();
   const before=await all();assert.equal(before.length,50);
   const other=client(db,api);
   assert.equal((await other.put({...other.base,enrollment})).status,409);
   assert.deepEqual(await all(),before);
   for(const f of protectedRows){
     const row=await f.get();assert.equal(row.revision,2);assert.equal(row.due,null);
     assert.equal((await f.put(f.legacy)).status,409);
   }
 });
 }finally{await mf.dispose()}
});

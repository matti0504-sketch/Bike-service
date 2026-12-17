import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
import {api} from '../../../recovery/dev-01b/historical/137.0/push-scheduler/worker.mjs';
import {noticeItem} from '../public/service-core/notification-policy.mjs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const {local:p}=JSON.parse(read('profile.example.json'));
const schema=read('../../../recovery/dev-01b/historical/137.0/push-scheduler/schema.sql');
const start=Date.parse('2035-01-30T23:00Z'),day=86400000;
const a=start+day,b=start+2*day,c=start+3*day;
const profile='uid:'+p.uid;
const zero={h:'0',km:'0'};
function plan(days,bike=p.bike,unit='d',date='2035-01-31'){
  return noticeItem({plan:{planId:'fork',bikeId:bike,mode:'ANY',cycleAnchorId:'c',
    conditions:[{id:'one',unit,interval:String(days),warning:'0',anchorId:'base'}],timeZone:'Europe/Warsaw'},
    anchors:{base:{id:'base',date,counters:zero}},reading:{counters:zero}}, {},[false,true,true],start);
}
async function fixture(t){
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(schema);
  const env={APP_ORIGIN:p.origin,ENROLLMENT:crypto.randomUUID(),NOTICE_DB:{
    prepare(sql){return {bind:(...args)=>({run:()=>({meta:db.prepare(sql).run(...args)})})}}
  }};
  const listeners={},slots=new Map(),events=[],writes=[];
  let now=start,fault='',delayed;
  const subscription={endpoint:p.subscription};
  const permission={permission:'granted'};
  const self={Notification:permission,registration:{scope:p.origin+'/',getNotifications:async()=>[],
    showNotification:async(_,x)=>events.push(x.data.ticket),
    pushManager:{subscribe:async()=>subscription,getSubscription:async()=>subscription}},
    addEventListener:(name,fn)=>listeners[name]=fn};
  async function send(url,options){
    assert.equal(url,p.scheduler);
    const data=JSON.parse(options.body);
    assert.deepEqual(Object.keys(data).sort(),['due','endpoint','enrollment','id']);
    writes.push(data.due);
    const apply=()=>api(new Request(url,{...options,headers:{...options.headers,Origin:p.origin}}),env);
    if(fault==='offline')throw Error('offline');
    if(fault==='delay'){delayed=apply;throw Error('timeout')}
    const result=await apply();
    if(fault==='lost')throw Error('timeout after commit');
    return result;
  }
  self.bsLocalScheduler={url:p.scheduler,send,getSubscription:async()=>subscription,subscribe:async()=>subscription};
  function boot(){
    const worker=read('../public/service-notice-worker.js');
    const storage=worker.slice(worker.indexOf('const db ='),worker.indexOf('function pushKey'));
    // Keep the worker's actual serialization queue. Simulate persistent structured clone storage.
    const queue=storage.slice(storage.indexOf('let operations'),storage.indexOf('async function store'));
    const context={importScripts(){},self,URL,crypto,atob,AbortSignal,Notification:permission,
      Date:class extends Date{static now(){return now}},fetch:send,
      store:async(k,...v)=>{
        if(!v.length)return structuredClone(slots.get(k));
        slots.set(k,structuredClone(v[0]));
        for(const [key,value] of Object.entries(v[1]??{}))slots.set(key,structuredClone(value));
      }};
    runInNewContext(read('../public/reminder-plan.js'),context);
    runInNewContext(worker.replace(storage,queue),context);
  }
  boot();
  async function message(data){
    let job,response;
    listeners.message({data,ports:[{postMessage:x=>response=x}],source:{url:p.origin+'/',type:'window'},waitUntil:x=>job=x});
    await job;
    return response.ok && response.value;
  }
  const pair=()=>message({type:'pair',profile,code:env.ENROLLMENT,config:{url:p.scheduler,publicKey:'AA'}});
  const update=(seq,items,changes={},flags={})=>message({type:'notice-local',
    handoff:{version:1,url:p.scheduler,hold:false,background:true,...flags},
    snapshot:{schema:2,engine:1,epoch:1,profile,enabled:true,sequence:seq,revision:seq,generation:'g',
      background:false,phases:['w','d','o'],items,...changes}});
  const due=()=>db.prepare('SELECT due FROM device').get()?.due;
  await message({type:'update',snapshot:{epoch:1,profile,revision:1,enabled:true,background:true,phases:['w','d','o'],
    items:[{bike:p.bike,service:'fork',cycle:'w1',counter:0,allowed:[false,true,true],dates:[[a,a,b]]}]}});
  assert.equal(await pair(),true);
  assert.equal(due(),a);
  return {enroll:data=>message({...data,code:env.ENROLLMENT}),update,due,slots,boot,events,writes,permission,message,pair,db,
    fail:value=>fault=value,late:()=>delayed(),push:async at=>{
      now=at;let job;listeners.push({waitUntil:x=>job=x});await job;
    }};
}
test('R01 W1 -> W2 SQLite successor replaces original without intermediate cancellation',async t=>{
  const f=await fixture(t);
  await f.update(1,[plan(2)]);
  t.diagnostic('W1='+a+' expected W2='+b+' SQLite='+f.due());
  assert.equal(f.due(),b);
  assert.deepEqual(f.writes,[a,b]);
  assert.equal(f.slots.get('snapshot').enabled,false);
});
const identity=(sequence,extra={})=>({profile,epoch:1,generation:'g',sequence,...extra});
const retry=(f,n,extra)=>f.message({type:'notice-retry',...identity(n,extra)});
test('R02 cancel when empty, disabled, or background switched off',async t=>{
  const f=await fixture(t);
  await f.update(1,[]);
  assert.equal(f.due(),null);
  await f.update(2,[plan(2)]);
  await f.update(3,[plan(3)],{enabled:false});
  assert.equal(f.due(),null);
  await f.update(4,[plan(2)]);
  await f.update(5,[plan(2)],{},{background:false});
  assert.deepEqual(f.writes,[a,null,b,null,b,null]);
});
test('R03 month end and leap day through the Service Core timeline',async t=>{
  const f=await fixture(t);
  await f.update(1,[plan(1,p.bike,'month')]);
  assert.equal(f.due(),Date.parse('2035-02-27T23:00Z'));
  const anchor='2036-01-31';
  const m=noticeItem({plan:{planId:'m',bikeId:p.bike,mode:'ANY',cycleAnchorId:'c',
    conditions:[{id:'one',unit:'month',interval:'1',warning:'0',anchorId:'base'}],timeZone:'Europe/Warsaw'},
    anchors:{base:{id:'base',date:anchor,counters:zero}},reading:{counters:zero}}, {},[false,true,true],Date.parse(anchor));
  await f.update(2,[m]);
  assert.equal(f.due(),Date.parse('2036-02-28T23:00Z'));
});
test('R04 R07 earliest of all bikes, no forecast for counters',async t=>{
  const f=await fixture(t);
  await f.update(1,[plan(3),plan(2,'other'),plan(10,'third','h')]);
  assert.equal(f.due(),b);
  await f.update(2,[plan(10,'third','h'),plan(1000000,'fourth','km')]);
  assert.equal(f.due(),null);
});
test('R08 concurrent tabs, high water, retired generation, invalid successor',async t=>{
  const f=await fixture(t);
  assert.deepEqual(await Promise.all([f.update(2,[plan(2)]),f.update(1,[plan(3)])]),[true,false]);
  assert.equal(await f.update(3,[],{revision:1}),false);
  assert.equal(await f.update(4,[],{epoch:0}),false);
  assert.equal(await f.update(5,[],{profile:'other'}),false);
  assert.equal(f.due(),b);
  await f.update(6,[plan(3)],{generation:'new',revision:1});
  assert.equal(await f.update(7,[]),false);
  assert.equal(await f.update(8,[{}],{generation:'new'}),false);
  assert.equal(f.due(),c);
  assert.deepEqual(f.writes,[a,b,c]);
});
test('R09 offline -> newer intent -> restart -> retry exact latest only',async t=>{
  const f=await fixture(t);
  f.fail('offline');
  await f.update(1,[plan(2)]);
  await f.update(2,[plan(3)]);
  assert.equal(f.due(),a);
  assert.equal(f.slots.get('localVersion').pending,true);
  f.boot();f.fail('');
  assert.equal(await retry(f,1),false);
  assert.ok(await retry(f,2));
  assert.equal(f.due(),c);
  assert.equal(await retry(f,2),false);
  assert.deepEqual(f.writes,[a,b,c,c]);
});
test('R09 lost response after commit, return to old ACK and pending cancellation',async t=>{
  const f=await fixture(t);
  f.fail('lost');
  assert.equal(await f.update(1,[plan(2)]),false);
  assert.equal(f.due(),b);
  f.boot();f.fail('');
  await f.update(2,[plan(1)]);
  assert.equal(f.due(),a);
  f.fail('offline');await f.update(3,[]);
  f.fail('');f.boot();await retry(f,3);
  assert.equal(f.due(),null);
});
test('R09 server ordering counterexample: late PUT overwrites a newer ACK',async t=>{
  const f=await fixture(t);
  f.fail('delay');await f.update(1,[plan(2)]);
  f.fail('');await f.update(2,[plan(3)]);
  assert.equal(f.due(),c);
  await f.late();
  assert.equal(f.due(),b);
  t.diagnostic('BLOCKED server ordering: acknowledged '+c+' then delayed PUT persisted '+f.due());
  await f.push(start);
  assert.equal(f.due(),c);
});
test('R10 recovery and permission changes discard pending work, logout clears binding',async t=>{
  const f=await fixture(t);
  f.fail('offline');await f.update(1,[plan(2)]);f.fail('');
  await f.update(2,[plan(3)],{generation:'restored'},{hold:true});
  assert.equal(await retry(f,1),false);
  await f.push(a);
  f.permission.permission='denied';
  await f.update(3,[plan(3)],{generation:'restored'});
  f.permission.permission='granted';
  await f.push(a);
  await f.update(4,[plan(3)],{profile:'other',epoch:2});
  await f.message({type:'update',snapshot:{epoch:3,enabled:false,items:[]}});
  assert.equal(f.slots.get('localVersion'),null);
  assert.equal(await f.update(5,[plan(3)]),false);
  assert.deepEqual(f.writes,[a,b]);
  assert.equal(f.due(),a);
});
test('R11 W2 pair, restart, early wake repairs lost due, due push, stale link',async t=>{
  const f=await fixture(t);
  f.slots.delete('device');f.db.exec('DELETE FROM device');
  await f.update(1,[plan(2)]);
  const pair={type:'pair',...identity(1),code:crypto.randomUUID(),config:{url:p.scheduler,publicKey:'AA'}};
  assert.equal(await f.message({...pair,sequence:0}),false);
  f.fail('lost');
  assert.equal(await f.enroll(pair),false);
  assert.equal(f.due(),b);
  f.boot();f.fail('');
  assert.ok(await f.enroll(pair));
  assert.equal(f.due(),b);
  f.db.exec('UPDATE device SET due=NULL,next_try=NULL');
  f.boot();await f.push(a);
  assert.equal(f.due(),b);
  await f.push(b);await f.push(b);
  assert.equal(f.events.length,1);
  assert.equal(f.due(),c);
  const target={type:'target',ticket:f.events[0]};
  assert.equal((await f.message(target)).bike,p.bike);
  await f.update(2,[],{generation:'new'});
  assert.equal(await f.message(target),null);
  assert.equal(f.due(),null);
});
test('R03 SQLite receives local midnight on 23/24/25-hour days',async t=>{
  const f=await fixture(t);
  let i=0;
  for(const [date,hours] of [['2035-02-01',24],['2035-03-25',23],['2035-10-28',25]]){
    const midnight=Date.parse(date+'T00:00:00');
    await f.push(midnight);
    const s=noticeItem({plan:{planId:'s',bikeId:p.bike,mode:'ANY',cycleAnchorId:'c',
      conditions:[{id:'one',unit:'d',interval:'1',warning:'0',anchorId:'base'}],timeZone:'Europe/Warsaw'},
      anchors:{base:{id:'base',date,counters:zero}},reading:{counters:zero}}, {},[false,true,true],midnight);
    await f.update(++i,[s]);
    assert.equal(f.due(),midnight+hours*3600000);
    t.diagnostic(date+' SQLite '+new Date(f.due()).toISOString());
  }
});
test('R05 SQLite, custom calendar replaces or combines with missing/known hours',async t=>{
  const f=await fixture(t);
  function combined(mode,kind,h){
    const s=noticeItem({plan:{planId:'s',bikeId:p.bike,mode:'ANY',cycleAnchorId:'c',
      conditions:[{id:'baseH',unit:'h',interval:'100',warning:'0',anchorId:'base'}],
      override:{kind,mode,conditions:[{id:'own',unit:'d',interval:'2',warning:'0',anchorId:'base'}]},
      timeZone:'Europe/Warsaw'},anchors:{base:{id:'base',date:'2035-01-31',counters:zero}},
      reading:{counters:h?{h}:{}}},{},[false,true,true],start);
    assert.ok(s);
    return s;
  }
  await f.update(1,[combined('ANY','add')]);assert.equal(f.due(),b);
  await f.update(2,[combined('ALL','add')]);assert.equal(f.due(),null);
  await f.update(3,[combined('ALL','add','100')]);assert.equal(f.due(),b);
  await f.update(4,[combined('ALL','replace')]);assert.equal(f.due(),b);
});

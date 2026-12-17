// Local compatibility probe. Imports historical request handler, never the scheduled entry point.
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
import {api} from '../../../recovery/dev-01b/historical/137.0/push-scheduler/worker.mjs';
import {noticeItem} from '../public/service-core/notification-policy.mjs';
import '../public/reminder-plan.js';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const {local:p,future}=JSON.parse(read('profile.example.json'));
const schema=read('../../../recovery/dev-01b/historical/137.0/push-scheduler/schema.sql');
const {next,current,thresholds}=globalThis.bsReminderPlan;
const allowed=[false,true,true];
const fixed={bike:p.bike,service:'fork',cycle:'c',allowed};
const zero={h:'0',km:'0'};
function item(date,now,unit='d',interval='1',counters=zero){
  return noticeItem({plan:{planId:'fork',bikeId:p.bike,mode:'ANY',cycleAnchorId:'c',
    conditions:[{id:'one',unit,interval,warning:'0',anchorId:'base'}],timeZone:'Europe/Warsaw'},
    anchors:{base:{id:'base',date,counters:zero}},reading:{counters}}, {},allowed,now);
}
test('E01 shared civil midnight including both DST changes',t=>{
  assert.equal(Intl.DateTimeFormat().resolvedOptions().timeZone,'Europe/Warsaw');
  for(const [date,instant,length] of [['2026-03-29','2026-03-29T22:00:00Z',23],
    ['2026-10-25','2026-10-25T23:00:00Z',25],['2026-01-01','2026-01-01T23:00:00Z',24]]){
    const start=Date.parse(date+'T00:00:00'),due=Date.parse(instant);
    const w1={...fixed,...thresholds({},{days:1,lastDate:date},null,{})};
    const w2=item(date,start);
    assert.equal(due-start,length*3600000);
    for(const entry of [w1,w2]){
      assert.equal(next([entry],start),due);
      assert.ok(current(entry,due-1)<2);
      assert.equal(current(entry,due),2);
    }
    t.diagnostic(date+' + '+length+'h => '+instant+' W1=W2');
  }
});
test('E02 h/km only change on measurements, no predicted timer',()=>{
  const now=Date.parse('2026-01-01T00:00:00');
  for(const unit of ['km','h'])for(const hit of [false,true]){
    const limit=unit==='km'?'1000000':'10';
    const w2=item('2026-01-01',now,unit,limit,{...zero,[unit]:hit?limit:'0'});
    const w1={...fixed,...thresholds({hours:+hit,km:+hit},{hours:unit==='h'?1:100,lastHours:0},
       unit==='km'?{interval:1,start:0}:null,{hours:0,km:0})};
    for(const entry of [w1,w2]){
      assert.equal(next([entry],now),null);
      assert.equal(current(entry,now),hit?2:0);
    }
  }
});
function setup(t){
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(schema);
  const env={APP_ORIGIN:p.origin,ENROLLMENT:crypto.randomUUID(),NOTICE_DB:{
    prepare(sql){return {bind:(...args)=>({run:()=>({meta:db.prepare(sql).run(...args)})})}}
  }};
  return {db,env};
}
test('E03 replay original schema on synthetic copy, repair index and rollback',t=>{
  const {db}=setup(t);
  db.exec("INSERT INTO device VALUES ('a','synthetic','test',100,200,300); CREATE TEMP TABLE original AS SELECT * FROM device;");
  const dump=()=>db.prepare('SELECT * FROM device').all();
  const prior=db.prepare('SELECT * FROM original').all();
  db.exec('DROP INDEX device_next; BEGIN;'+schema+schema+' COMMIT;');
  assert.deepEqual(dump(),prior);
  assert.deepEqual(db.prepare('PRAGMA table_info(device)').all().map(x=>x.name),
    ['id','token_hash','endpoint','due','next_try','touched']);
  const indexes=db.prepare('PRAGMA index_list(device)').all().map(x=>x.name);
  for(const k of ['device_next','device_touched'])assert.ok(indexes.includes(k));
  db.exec('BEGIN; DELETE FROM device;');
  assert.throws(()=>db.exec('INSERT INTO missing VALUES(1)'));
  db.exec('ROLLBACK;');
  assert.deepEqual(dump(),prior);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
});
test('E04 W1 CORS, enrollment, endpoint and schedule boundary',async t=>{
  const {env}=setup(t);
  const token=crypto.randomUUID()+crypto.randomUUID();
  const base={id:crypto.randomUUID(),endpoint:p.subscription,due:null};
  const call=(value,origin=p.origin,method='PUT',auth=token)=>api(new Request(p.scheduler,{
    method,headers:{Origin:origin,Authorization:'Bearer '+auth},body:JSON.stringify(value)}),env);
  const pre=await call({},p.origin,'OPTIONS');
  assert.equal(pre.status,204);
  assert.equal(pre.headers.get('Access-Control-Allow-Origin'),p.origin);
  assert.equal((await call(base,'https://foreign.invalid')).status,404);
  assert.equal((await call(base,p.origin,'PUT','')).status,401);
  assert.equal((await call(base)).status,403);
  for(const bad of [{id:'bad'},{endpoint:'https://example.invalid/x'},{due:1},{due:'1'}])
    assert.equal((await call({...base,...bad})).status,400);
  assert.equal((await call({...base,enrollment:env.ENROLLMENT})).status,204);
  assert.equal((await call(base,p.origin,'PUT',crypto.randomUUID()+crypto.randomUUID())).status,403);
  assert.equal((await call({...base,id:crypto.randomUUID(),enrollment:env.ENROLLMENT})).status,409);
});
for(const version of ['137.0','138.0','DEV04'])
test('E05 '+version+' worker -> historical API -> SQLite',async t=>{
  assert.equal(p.transport,'in-memory');
  assert.deepEqual(future,{enabled:false,killSwitch:true,allowedOrigins:[],schedulerOrigins:[],w2Background:false});
  const {db,env}=setup(t);
  const slots=new Map(),listeners={},writes=[];
  const subscription={endpoint:p.subscription};
  const self={registration:{scope:p.origin+'/',getNotifications:async()=>[],
    pushManager:{subscribe:async()=>subscription,getSubscription:async()=>subscription}},
    addEventListener:(name,fn)=>listeners[name]=fn};
  // Keep the worker's message handling and request serialization. Replace IDB and network only.
  const root=version==='DEV04'?'../public/':'../../../recovery/dev-01b/historical/'+version+'/public/';
  const worker=read(root+'service-notice-worker.js');
  const source=worker.slice(worker.indexOf('const db ='),worker.indexOf('function pushKey'));
  assert.ok(source.includes('async function store'));
  const mock=async (url,options)=>{
    assert.equal(url,p.scheduler);
    const data=JSON.parse(options.body);
    assert.deepEqual(Object.keys(data).sort(),['due','endpoint','enrollment','id']);
    assert.equal(data.endpoint,p.subscription);
    writes.push(data.due);
    return api(new Request(url,{...options,headers:{...options.headers,Origin:p.origin}}),env);
  };
  const context={importScripts(){},self,URL,crypto,atob,AbortSignal,
    fetch:mock,enqueue:fn=>fn(),store:async(k,...v)=>{
      if(!v.length)return slots.get(k);
      slots.set(k,v[0]);
      for(const [key,value] of Object.entries(v[1]??{}))slots.set(key,value);
    }};
  runInNewContext(read(root+'reminder-plan.js'),context);
  runInNewContext(worker.replace(source,''),context);
  async function message(data){
    let job,response;
    listeners.message({data,ports:[{postMessage:x=>response=x}],source:{url:p.origin+'/',type:'window'},waitUntil:x=>job=x});
    await job;
    assert.ok(response.ok);
    return response.value;
  }
  const now=Date.now(),a=now+3600000,b=a+60000;
  const profile='uid:'+p.uid;
  const update=(revision,due)=>message({type:'update',snapshot:{revision,profile,epoch:1,enabled:true,
    background:true,items:due===null?[]:[{...fixed,counter:0,dates:[[due,due,due+10000]]}]}});
  const due=()=>db.prepare('SELECT due FROM device').get().due;
  await update(1,a);
  const pair={type:'pair',profile,code:env.ENROLLMENT,config:{url:p.scheduler,publicKey:'AA'}};
  assert.equal(await message({...pair,profile:'foreign'}),false);
  assert.equal(await message(pair),true);
  assert.equal(due(),a);
  await update(2,b);await update(3,b);
  assert.equal(due(),b);
  await update(4,null);
  assert.equal(due(),null);
  assert.deepEqual(writes,[a,b,null]);
  if(version!=='DEV04')return;
  await update(5,a);
  assert.equal(await message({type:'notice-local',snapshot:{schema:2,engine:1,epoch:1,profile,
    enabled:true,sequence:1,generation:'g',revision:1,background:false,phases:['w','d','o'],items:[]}}),true);
  assert.equal(slots.get('snapshot').enabled,false);
  let wake;listeners.push({waitUntil:promise=>wake=promise});await wake;
  assert.deepEqual(writes,[a,b,null,a]);
  assert.equal(due(),a);
  t.diagnostic('W1 due retained in scheduler on W2 transition; old slot disabled; zero W2 writes');
});

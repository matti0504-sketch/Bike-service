// Disposable local D1 only. No account or real subscription input.
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {input,client} from '../dev04er2/before.mjs';
import {changes,migrate} from '../dev04er2/migrate.mjs';
const {Miniflare}=createRequire(resolve('package.json'))('miniflare');
const origin='https://demo.invalid',enrollment=crypto.randomUUID();
const mf=new Miniflare({host:'127.0.0.1',port:0,d1Persist:false,
 workers:['active','worker','negative'].map(name=>({name,routes:[name+'.invalid/*'],modules:true,compatibilityDate:'2026-03-01',
   script:readFileSync(new URL('../dev04er2/'+(name==='negative'?'worker':name)+'.mjs',import.meta.url),'utf8'),
   bindings:{APP_ORIGIN:origin,ENROLLMENT:enrollment},
   outboundService:()=>new Response(null,{status:503}),
   d1Databases:{NOTICE_DB:name==='negative'?'pre-copy':'pre-test',RESTORE:'pre-copy'}}))});
try {
 const db=await mf.getD1Database('NOTICE_DB','active'),back=await mf.getD1Database('RESTORE','active');
 const old='active',fixed='worker';
 const rows=async(d,q)=>(await d.prepare(q).all()).results;
 const schema=d=>rows(d,'PRAGMA table_info(device)');
 const idx=async d=>Promise.all((await rows(d,'PRAGMA index_list(device)')).map(async x=>[x,await rows(d,'PRAGMA index_info('+x.name+')')]));
 const data=d=>rows(d,'SELECT id,token_hash,endpoint,due,next_try,touched FROM device ORDER BY id');
 const integrity=async d=>{
   const snapshot=new DatabaseSync(':memory:');
   snapshot.exec(input);
   if((await schema(d)).length===11)snapshot.exec(changes.join('\n'));
   for(const r of await rows(d,'SELECT * FROM device')){
     const v=Object.values(r);
     snapshot.prepare('INSERT INTO device VALUES('+v.map(()=>'?').join()+')').run(...v);
   }
   assert.equal(snapshot.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
   snapshot.close();
   console.log('SQLite logical copy integrity_check ok');
   try{assert.equal(Object.values((await rows(d,'PRAGMA quick_check'))[0])[0],'ok');console.log('D1 quick_check ok')}
   catch(e){if(!String(e).includes('SQLITE_AUTH'))throw e;console.log('D1 quick_check BLOCKED SQLITE_AUTH')}
 };
 for(const d of [db,back])await d.exec(input.trim());
 let active=old;
 const api={fetch:async r=>mf.dispatchFetch('https://'+active+'.invalid/schedule',{method:'PUT',headers:Object.fromEntries(r.headers),body:await r.text()})};
 const {base,put}=client(db,api);
 const due=Date.now()+3600000;
 assert.equal((await put({...base,enrollment,due})).status,204);
 const initial=await data(db),columns=await schema(db),indexes=await idx(db);
 assert.equal(initial.length,1);assert.equal(columns.length,6);assert.equal(indexes.length,4);
 await integrity(db);
 console.log('A active / 6 columns: synthetic W1 204, 4 indexes');
 for(let i=1;i<=changes.length;i++){
   await assert.rejects(db.batch([...changes.slice(0,i),changes[0]].map(q=>db.prepare(q))),/duplicate column/i);
   assert.deepEqual(await schema(db),columns);assert.deepEqual(await idx(db),indexes);
   assert.deepEqual(await data(db),initial);
 }
 console.log('Interrupted D1 batch after steps 1..5: complete rollback PASS');
 assert(await migrate(db));assert.equal(await migrate(db),false);
 assert.deepEqual((await schema(db)).slice(0,6),columns);assert.equal((await schema(db)).length,11);
 assert.deepEqual(await idx(db),indexes);assert.deepEqual(await data(db),initial);
 await integrity(db);
 console.log('B 11 columns, 4 indexes, 6/6 original values preserved; repeat no-op PASS');
 assert.equal((await put({...base,due})).status,204);
 active=fixed;
 assert.equal((await put({...base,due})).status,204);
 const state=async()=> (await put({id:base.id,v:2,op:'state'})).json();
 const body={...base,v:2,op:'rotate',epoch:1,revision:1,previous:(await state()).op_hash,due};
 assert.equal((await put(body)).status,200);
 const cancel={...base,v:2,op:'set',epoch:1,revision:2};
 assert.equal((await put(cancel)).status,200);
 assert.equal((await put({...base,due,enrollment})).status,409);
 assert.equal((await put(body)).status,409);
 const current=(await rows(db,'SELECT * FROM device'))[0];
 assert.equal(current.due,null);assert.equal(current.next_try,null);assert.equal(current.revision,2);
 await integrity(db);
 console.log('C R09 W1 before takeover 204, rotate 200, cancel 200, late rotate and legacy 409 PASS');
 await back.prepare('INSERT INTO device VALUES(?,?,?,?,?,?)').bind(...Object.values(initial[0])).run();
 assert.deepEqual(await schema(back),columns);assert.deepEqual(await idx(back),indexes);
 assert.deepEqual(await data(back),initial);await integrity(back);
 console.log('Isolated restore of A into separate D1: original 6 columns, 4 indexes, 1 row identical PASS');
 // Negative pairing on disposable copy of the pre-takeover state only.
 await assert.rejects(back.prepare('SELECT epoch,revision FROM device').all(),/no such column/i);
 active='negative';
 let denied=false;
 try{const r=await put({...base,due});denied=r.status>=500}
 catch(e){denied=/no such column|D1_ERROR/.test(String(e))}
 assert(denied);assert.deepEqual(await data(back),initial);
 console.log('Negative pairing R09 / 6 columns failed as expected, no mutation');
 active=old;
 assert.equal((await put({...base,due})).status,204);
 const unsafe=(await rows(db,'SELECT * FROM device'))[0];
 assert(unsafe.due===due && unsafe.op_hash===current.op_hash && unsafe.revision===2);
 console.log('Negative pairing active / protected: late W1 overwrites null with unchanged watermark. Downgrade STOP. Disposable fixture discarded');
}finally{await mf.dispose()}

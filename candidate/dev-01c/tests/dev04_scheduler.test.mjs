// Historical scheduler only. Substitute signing in memory. Never contact an endpoint.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../../../recovery/dev-01b/historical/137.0/push-scheduler/'+name,import.meta.url),'utf8');
const source=read('worker.mjs');
const stub=source.replace(/export async function authorization[^]*?(?=export async function api)/,
  'async function authorization(){return "stub"}\n');
assert.notEqual(source,stub);
const {sendDue}=await import('data:text/javascript;base64,'+Buffer.from(stub).toString('base64'));

test('DEV04 16/17 historical sendDue: SQLite, stub signing and transport',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(read('schema.sql'));
  const env={VAPID_JWK:'{}',NOTICE_DB:{prepare(sql){
    const stmt=db.prepare(sql);
    return {bind:(...args)=>({all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})})};
  }}};
  const get=()=>db.prepare('SELECT * FROM device').get();
  for(const status of [404,410,503,'timeout','concurrent']){
    db.exec("INSERT OR REPLACE INTO device VALUES ('test','','https://fcm.googleapis.com/synthetic',1,1,1)");
    let calls=0, valid=true;
    async function transport(url,options){
      calls++;
      valid &&= options.body===undefined && options.method==="POST";
      if(status==='concurrent'){
        db.exec('UPDATE device SET due=99,next_try=99');
        return {status:410};
      }
      if(status==='timeout')throw Error('timeout');
      return {status};
    }
    await sendDue(env,1,transport);
    assert.equal(calls,1);
    if(status==='concurrent')assert.equal(get().due,99);
    else if([404,410].includes(status))assert.equal(get(),undefined);
    else{
      assert.equal(get().next_try,900001);
      await sendDue(env,900000,transport);
      assert.equal(calls,1);
      const success=async()=>{calls++;return {status:201}};
      await sendDue(env,900001,success);
      await sendDue(env,900002,success);
      assert.equal(calls,2);
      assert.equal(get().due,null);
      assert.equal(get().next_try,null);
    }
    assert.ok(valid);
    t.diagnostic('synthetic '+status+' calls='+calls);
  }
});

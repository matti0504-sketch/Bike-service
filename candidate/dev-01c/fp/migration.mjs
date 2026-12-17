import {DatabaseSync} from 'node:sqlite';
import {make,read} from './lab.mjs';
import {changes,migrate} from '../dev04er2/migrate.mjs';
import assert from 'node:assert/strict';
const mf=make(read('../pre3b/stop.mjs'));
try{
 const db=await mf.getD1Database('NOTICE_DB');
 const rows=async q=>(await db.prepare(q).all()).results;
 const exec=q=>db.prepare(q).run();
 const reset=async()=>{
  await exec('DROP TABLE IF EXISTS device');
  await db.exec(read('../dev04er2/input-schema.sql').trim());
  await exec("INSERT INTO device VALUES('fixture','dummy','https://fixture.invalid/',7,8,9)");
 };
 const state=async()=>[await rows("SELECT type,name,sql FROM sqlite_master WHERE tbl_name='device' ORDER BY name"),await rows('SELECT * FROM device')];
 await reset();
 const original=await state();
 for(let i=1;i<=changes.length;i++){
  const fail={prepare:q=>db.prepare(q),batch:xs=>db.batch(xs.toSpliced(i,0,db.prepare(changes[0])))};
  await assert.rejects(migrate(fail),/duplicate column/i);
  assert.deepEqual(await state(),original);
  console.log('M1 batch failure after statement',i,'rollback schema + row PASS');
 }
 await assert.rejects(migrate({prepare:q=>db.prepare(q),batch:async xs=>{await db.batch(xs);throw Error('lost ACK')}}),/lost ACK/);
 const target=await state();
 assert.deepEqual(target[1],[{...original[1][0],epoch:0,revision:0,op_hash:null,lease:null,expired:0}]);
 assert.equal(await migrate(db),false);assert.deepEqual(await state(),target);
 // The D1 binding denies integrity_check. Check a fresh logical reconstruction.
 const copy=new DatabaseSync(':memory:');
 for(const item of [...target[0]].sort((a,b)=>Number(b.type==="table")-Number(a.type==="table")))if(item.sql)copy.exec(item.sql);
 for(const record of target[1])copy.prepare('INSERT INTO device VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(...Object.values(record));
 assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
 assert.deepEqual({...copy.prepare('SELECT * FROM device').get()},target[1][0]);
 copy.close();
 console.log('M2 lost ACK, retry, defaults, indexes and logical SQLite copy integrity PASS');
 for(const [i,sql] of [[1,changes[0]],[2,'ALTER TABLE device ADD COLUMN surprise TEXT'],[3,'DROP INDEX device_next'],[4,'CREATE TRIGGER extra AFTER UPDATE ON device BEGIN SELECT 1; END']]){
  await reset();await exec(sql);
  const old=await state();await assert.rejects(migrate(db),/schema|index/);
  assert.deepEqual(await state(),old);console.log('M3 reject drift',i,'PASS');
 }
} finally {await mf.dispose()}

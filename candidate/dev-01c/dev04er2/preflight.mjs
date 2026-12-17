// Independent baseline checks only. No Cloudflare client, migration or scheduler imports.
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const input=read('input-schema.sql');
const legacy=read('../../../recovery/dev-01b/historical/137.0/push-scheduler/schema.sql');
const seed="INSERT INTO device VALUES ('fixture','synthetic','https://fixture.invalid/one',1000,2000,3000)";
const queries=['PRAGMA table_info(device)','PRAGMA index_list(device)',
  ...['device_next','device_touched','sqlite_autoindex_device_1','sqlite_autoindex_device_2'].map(k=>'PRAGMA index_info('+k+')')];
function fixture(sql){
  const db=new DatabaseSync(':memory:');
  db.exec(sql);
  return db;
}
test('Input DDL vs historical 137.0: columns, constraints, two user and two automatic indexes',()=>{
  const db=fixture(input),historical=fixture(legacy);
  try{
    for(const sql of queries)assert.deepEqual(db.prepare(sql).all(),historical.prepare(sql).all());
    assert.equal(db.prepare(queries[1]).all().length,4);
    db.exec(seed);
    assert.throws(()=>db.exec(seed.replace("'fixture'","'other'")),/UNIQUE/);
    db.exec(legacy);
    assert.equal(db.prepare('SELECT count(*) FROM device').get()['count(*)'],1);
  }finally{db.close();historical.close()}
});
test('SQLite: synthetic snapshot and restoration into a new database',()=>{
  const original=fixture(input),restored=fixture(input);
  try{
    original.exec(seed);
    const copy=original.prepare('SELECT * FROM device').all();
    original.exec('UPDATE device SET due=NULL,next_try=NULL');
    for(const row of copy)restored.prepare('INSERT INTO device VALUES(?,?,?,?,?,?)').run(...Object.values(row));
    assert.deepEqual(restored.prepare('SELECT * FROM device').all(),copy);
    assert.equal(restored.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  }finally{original.close();restored.close()}
});
if(process.argv.includes('--d1'))test('Miniflare D1: synthetic baseline, failed batch rollback, copy to separate binding',async t=>{
  const load=createRequire(resolve('package.json'));
  const {Miniflare}=load('miniflare');
  t.diagnostic('Miniflare '+load('miniflare/package.json').version);
  const mf=new Miniflare({host:'127.0.0.1',port:0,modules:true,compatibilityDate:'2026-03-01',
    compatibilityFlags:process.argv.includes('--source-flag')?['fetch_redirect_error']:[],script:'export default {fetch(){return new Response(null,{status:404})}}',
    d1Databases:['NOTICE_DB','COPY'],d1Persist:false});
  try{
    const a=await mf.getD1Database('NOTICE_DB'),b=await mf.getD1Database('COPY');
    for(const db of [a,b])await db.exec(input.trim());
    await a.prepare(seed).run();
    const rows=async db=>(await db.prepare('SELECT * FROM device').all()).results;
    const before=await rows(a);
    await assert.rejects(a.batch([a.prepare('UPDATE device SET due=NULL'),a.prepare(seed)]),/UNIQUE/);
    assert.deepEqual(await rows(a),before);
    await b.prepare('INSERT INTO device VALUES(?,?,?,?,?,?)').bind(...Object.values(before[0])).run();
    assert.deepEqual(await rows(b),before);
    for(const sql of queries)assert.deepEqual((await a.prepare(sql).all()).results,(await b.prepare(sql).all()).results);
    assert.equal((await a.prepare(queries[0]).all()).results.length,6);
    assert.equal((await a.prepare(queries[1]).all()).results.length,4);
  }finally{await mf.dispose()}
});

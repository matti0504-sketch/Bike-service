import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
if(process.argv.length!==3||process.argv[2]!=='--synthetic'){console.log('STOP • specify --synthetic for local execution');process.exit(0)}
const load=createRequire(resolve(process.env.FP_LAB,'package.json'));
const {Miniflare,convertV4MiniflareOptions}=load('miniflare');
assert.equal(load('miniflare/package.json').version,'5.20261210.1');
assert.equal(load('workerd/package.json').version,'1.20261210.1');
const read=f=>readFileSync(new URL('../dev04er2/'+f,import.meta.url),'utf8');
const sha=s=>createHash('sha256').update(s).digest('hex');
const sql=read('migration.sql');
assert.equal(sha(sql),'e18aca5a208662f645127a313d6fe887a63909d6fc8173b5e276e21c17ebe4f5');
const body=read('migrate.mjs').slice(read('migrate.mjs').indexOf('export async function migrate')).replace('export async','async');
const start=Date.now(),run=randomUUID(),id=randomUUID(),name='dev-04-lab-'+run;
const mark=sha(JSON.stringify([name,id,run])),key=randomUUID();
const script=`const changes=${JSON.stringify(sql.trim().split('\n'))};
${body}
export default {async fetch(req,env){
 if(req.method!=='POST'||req.url!=='https://lab.invalid/run'||req.headers.get('x-local')!==env.KEY)return new Response(null,{status:404});
 const d=env.LAB_DB;
 const args=await req.json();
 let meta=[];
 const remember=res=>{meta.push(res.meta);return res};
 const guard=()=>d.prepare("INSERT INTO lab_marker SELECT 2,'invalid',0 WHERE NOT EXISTS(SELECT 1 FROM lab_marker WHERE slot=1 AND tag=? AND enabled=1)").bind(env.MARK);
 const batch=async xs=>{
  const result=await d.batch([guard(),...xs]);
  for(const item of result)remember(item);
 };
 const view={prepare:q=>({all:async()=>remember(await d.prepare(q).all())}),batch:xs=>batch(xs.map(z=>d.prepare(z.q)))};
 const state=await d.prepare('SELECT tag,enabled FROM lab_marker WHERE slot=1').first();
 if(!state||args.marker!==env.MARK||state.tag!==env.MARK||state.enabled!==1)return new Response(null,{status:403});
 const model={...view,prepare:q=>({...view.prepare(q),q})};
 try{
  if(args.action==='migrate'){
   const applied=await migrate(model);
   return Response.json({applied,meta});
  }
  if(args.action==='fault'&&Number.isInteger(args.i)&&args.i>0&&args.i<=5){
   await batch(changes.toSpliced(args.i,0,changes[0]).map(q=>d.prepare(q)));
   return new Response(null,{status:500});
  }
  if(args.action==='write'){
   await batch([d.prepare('UPDATE device SET touched=touched+1 WHERE id=?').bind('lab-1')]);
   return Response.json({meta});
  }
 }catch(e){
  const fault=/duplicate column name: epoch/i.test(e.message)?'duplicate':/^(schema|index)$/.test(e.message)?'schema':'unknown';
  return Response.json({fault,meta},{status:409});
 }
 return new Response(null,{status:400});
}};`;
const opts=convertV4MiniflareOptions({host:'127.0.0.1',port:0,workers:[{name,script,modules:true,compatibilityDate:'2026-03-01',compatibilityFlags:['fetch_redirect_error'],bindings:{KEY:key,MARK:mark},d1Databases:{LAB_DB:id},outboundService:()=>{throw Error('STOP')}}]});
const mf=new Miniflare(opts);
let calls=0,reads=0,writes=0,bytes=0;
function account(m){reads+=m.rows_read;writes+=m.rows_written;bytes=Math.max(bytes,m.size_after);assert(reads<=10000&&writes<=1000&&bytes<=10000000)}
try{
 const db=await mf.getD1Database('LAB_DB');
 const query=async q=>{const r=await db.prepare(q).all();account(r.meta);return r.results};
 const check=async()=>{
  assert.equal(name,'dev-04-lab-'+run);assert.equal(mark,sha(JSON.stringify([name,id,run])));
  assert.deepEqual(await query('SELECT tag,enabled FROM lab_marker'),[{tag:mark,enabled:1}]);
 };
 const mutation=async q=>{await check();return query(q)};
 const call=async(action,status=200,i=0,marker=mark)=>{
  assert(++calls<=200&&Date.now()-start<23*3600000);
  const r=await mf.dispatchFetch('https://lab.invalid/run',{method:'POST',headers:{'x-local':key},body:JSON.stringify({action,i,marker})});
  assert.equal(r.status,status);
  if(status===403)return;
  const data=await r.json();data.meta.forEach(account);return data;
 };
 assert.equal((await query("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'")).length,0);
 await db.batch([db.prepare('CREATE TABLE lab_marker(slot INTEGER PRIMARY KEY CHECK(slot=1),tag TEXT,enabled INTEGER)'),db.prepare('INSERT INTO lab_marker VALUES(1,?,1)').bind(mark)]).then(rs=>rs.forEach(r=>account(r.meta)));
 await check();await call('write',403,0,'wrong');
 console.log('L02 isolated ephemeral local D1 + mismatched marker rejection PASS');
 for(const q of read('input-schema.sql').trim().split('\n'))await mutation(q);
 for(let i=1;i<=3;i++)await mutation(`INSERT INTO device VALUES('lab-${i}','dummy-${i}','https://test.invalid/${i}',${i===1?'NULL,NULL':'10,11'},12)`);
 const snapshot=async()=>({ddl:await query("SELECT type,name,sql FROM sqlite_master WHERE tbl_name='device' ORDER BY name"),cols:await query('PRAGMA table_info(device)'),idx:await query('PRAGMA index_list(device)'),data:await query('SELECT * FROM device ORDER BY id')});
 const initial=await snapshot();
 assert(initial.cols.length===6&&initial.idx.length===4&&initial.data.length===3);
 console.log('L03 initial',sha(JSON.stringify(initial)),'PASS');
 for(let i=1;i<=5;i++){
  assert.equal((await call('fault',409,i)).fault,'duplicate');
  assert.deepEqual(await snapshot(),initial);console.log('L04 rollback after',i,'unchanged DDL/indexes/rows PASS');
 }
 for(const [q,undo] of [['ALTER TABLE device ADD COLUMN stale TEXT','ALTER TABLE device DROP COLUMN stale'],[sql.split('\n')[0],'ALTER TABLE device DROP COLUMN epoch'],['CREATE INDEX drift ON device(due)','DROP INDEX drift'],['CREATE TRIGGER drift AFTER UPDATE ON device BEGIN SELECT 1; END','DROP TRIGGER drift']]){
  await mutation(q);const before=await snapshot();
  assert.equal((await call('migrate',409)).fault,'schema');assert.deepEqual(await snapshot(),before);
  await mutation(undo);console.log('L07 refused drift',q.split(' ').slice(0,6).join(' '),'PASS');
 }
 const prior=await snapshot();assert.deepEqual(prior.data,initial.data);assert.deepEqual(prior.idx,initial.idx);assert.deepEqual(prior.cols,initial.cols);
 await call('migrate'); // deliberately discard success payload at the application boundary
 const after=await snapshot();
 assert.deepEqual(after.data,initial.data.map(x=>({...x,epoch:0,revision:0,op_hash:null,lease:null,expired:0})));
 assert.deepEqual(after.idx,initial.idx);assert.equal(after.cols.length,11);
 assert.equal((await call('migrate')).applied,false);assert.deepEqual(await snapshot(),after);
 console.log('L05 L06 L08 migrated, simulated lost ACK, replay and defaults PASS');
 const dir=mkdtempSync(tmpdir()+'/dev04-lab-');
 const backup=JSON.stringify(after);
 writeFileSync(dir+'/device.json',backup,{flag:'wx',mode:0o600});
 const copy=new DatabaseSync(dir+'/copy.db');
 const restored=JSON.parse(readFileSync(dir+'/device.json','utf8'));
 for(const kind of ['table','index'])for(const x of restored.ddl)if(x.type===kind&&x.sql)copy.exec(x.sql);
 for(const x of restored.data)copy.prepare('INSERT INTO device VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(...Object.values(x));
 assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
 assert.deepEqual(copy.prepare('SELECT * FROM device ORDER BY id').all().map(x=>({...x})),after.data);
 copy.close();
 console.log('L09 logical device export and SQLite integrity PASS',sha(backup));
 const delayed=Promise.withResolvers();
 const late=delayed.promise.then(()=>call('write',403));
 const ack=Promise.withResolvers();
 const pending=call('write').then(()=>ack.promise);
 for(let i=0;i<50;i++){if((await query("SELECT touched FROM device WHERE id='lab-1'"))[0].touched===13)break;await new Promise(r=>setTimeout(r,10))}
 assert.equal((await snapshot()).data[0].touched,13);
 await mutation('UPDATE lab_marker SET enabled=0');
 const stopped=await snapshot();
 delayed.resolve();ack.resolve();await Promise.all([pending,late,call('write',403),call('write',403)]);
 await assert.rejects(db.batch([db.prepare("INSERT INTO lab_marker SELECT 2,'invalid',0 WHERE NOT EXISTS(SELECT 1 FROM lab_marker WHERE slot=1 AND tag=? AND enabled=1)").bind(mark),db.prepare('UPDATE device SET touched=0')]),/CHECK constraint/i);
 assert.deepEqual(await snapshot(),stopped);
 console.log('L10 delayed dispatch, committed-before-stop, delayed client ACK, concurrent refusal, in-batch barrier PASS');
 console.log('local observations only',JSON.stringify({calls,reads,writes,bytes,ms:Date.now()-start}),'partial metadata, excludes failed statements and internal checks');
}finally{await mf.dispose()}

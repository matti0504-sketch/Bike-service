import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import original from './active.mjs';
export const input=readFileSync(new URL('input-schema.sql',import.meta.url),'utf8');
export function client(db,worker){
  const env={APP_ORIGIN:'https://demo.invalid',ENROLLMENT:crypto.randomUUID(),NOTICE_DB:db,VAPID_JWK:'{}'};
  const token=crypto.randomUUID()+crypto.randomUUID();
  const base={id:crypto.randomUUID(),endpoint:'https://fcm.googleapis.com/'+crypto.randomUUID(),due:null};
  async function put(body,auth=token,origin=env.APP_ORIGIN,method='PUT'){
    return worker.fetch(new Request('https://local.invalid/schedule',{method,headers:{Origin:origin,Authorization:'Bearer '+auth},body:JSON.stringify(body)}),env);
  }
  return {env,base,put,token};
}
export async function race(put,make,expected,read){
  let late;
  const start=Date.now()+600000;
  await assert.rejects(new Promise((_,reject)=>{
    late=()=>put(make(2,start));
    setTimeout(()=>reject(Error('timeout')),5);
  }),/timeout/);
  const b=await put(make(3,start+1000));
  assert(b.ok);
  assert.equal((await read()).due,start+1000);
  const a=await late();
  assert.equal(a.status,expected);
  assert.equal((await read()).due,expected===204?start:start+1000);
  console.log('A timeout -> B',b.status,'-> late A',a.status,'-> stored',expected===204?'A (R09 reproduced)':'B (protected)');
}
if(import.meta.main){
 const file=readFileSync(new URL('active.mjs',import.meta.url));
 assert.equal(file.length,6399);
 assert.equal(createHash('sha256').update(file).digest('hex'),'4a3cf656d1ffd44d602ddc82b89a6655ed7ff8a4ec309c09004a6536e6806587');
 const db=new DatabaseSync(':memory:');
 db.exec(input);
 const {base,put,env}=client({prepare:sql=>({bind:(...args)=>({run:()=>({meta:db.prepare(sql).run(...args)})})})},original);
 assert.equal((await put({...base,enrollment:env.ENROLLMENT})).status,204);
 await race(put,(_,due)=>({...base,due}),204,()=>db.prepare('SELECT due FROM device').get());
 db.close();
}

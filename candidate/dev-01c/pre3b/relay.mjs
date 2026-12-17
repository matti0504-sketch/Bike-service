// Line protocol for a disposable browser fixture, never a service listener.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {createInterface} from 'node:readline';
import assert from 'node:assert/strict';
import {input} from '../dev04er2/before.mjs';
import {migrate} from '../dev04er2/migrate.mjs';
const {Miniflare}=createRequire(resolve('package.json'))('miniflare');
const origin='https://demo.invalid',enrollment=crypto.randomUUID();
const mf=new Miniflare({host:'127.0.0.1',port:0,modules:true,compatibilityDate:'2026-03-01',
 script:readFileSync(new URL('../dev04er2/worker.mjs',import.meta.url),'utf8'),
 bindings:{APP_ORIGIN:origin,ENROLLMENT:enrollment},outboundService:()=>new Response(null,{status:503}),
 d1Databases:['NOTICE_DB'],d1Persist:false});
try{
 const db=await mf.getD1Database('NOTICE_DB');
 await db.exec(input.trim());await migrate(db);
 console.log('READY');
 for await(const line of createInterface({input:process.stdin})){
   const {body,authorization,seed}=JSON.parse(line);
   const send=o=>mf.dispatchFetch('https://scheduler.invalid/schedule',{method:'PUT',headers:{Origin:origin,Authorization:authorization},body:JSON.stringify(o)});
   if(seed){
     const legacy={id:body.id,endpoint:body.endpoint,due:body.due,enrollment};
     assert.equal((await send(legacy)).status,204);
     const state=await (await send({id:body.id,v:2,op:'state'})).json();
     body.op='rotate';body.previous=state.op_hash;
   }
   const r=await send(body);
   const result=r.status===200?await r.json():{};
   const row=await db.prepare('SELECT due,next_try,revision,epoch FROM device WHERE id=?').bind(body.id).first();
   if(r.status===200 && body.op!=='state'){
     assert.equal(row.due,body.due);assert.equal(row.next_try,body.due);
     assert.equal(row.revision,body.revision);assert.equal(row.epoch,body.epoch);
   }
   console.log(JSON.stringify({status:r.status,result}));
 }
}finally{await mf.dispose()}

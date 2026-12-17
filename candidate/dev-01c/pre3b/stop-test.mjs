import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {Miniflare}=createRequire(resolve('package.json'))('miniflare');
let outbound=0;
const mf=new Miniflare({host:'127.0.0.1',port:0,modules:true,compatibilityDate:'2026-03-01',
 script:readFileSync(new URL('./stop.mjs',import.meta.url),'utf8'),
 outboundService:()=>{outbound++;return new Response(null,{status:503})}});
try{
 for(const method of ['GET','PUT','OPTIONS','POST']){
  const r=await mf.dispatchFetch('https://local.invalid/schedule',{method});
  assert.equal(r.status,503);assert.equal(r.headers.get('Cache-Control'),'no-store');
 }
 const w=await mf.getWorker();
 await Promise.all([w.scheduled(),w.scheduled()]);
 assert.equal(outbound,0);
 console.log('STOP template workerd: GET/PUT/OPTIONS/POST 503 no-store, two scheduled calls with no bindings or egress PASS');
}finally{await mf.dispose()}

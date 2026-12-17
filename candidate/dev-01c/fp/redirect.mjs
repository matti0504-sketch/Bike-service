import {make,setup,read} from './lab.mjs';
import assert from 'node:assert/strict';
// Exercise the original sendDue inside workerd. Only the signature and the
// upstream are synthetic. Record rejection vs a normal response explicitly.
const src=read('../dev04er2/worker.mjs').replace('fetch:api,scheduled',`async fetch(req,env){
 let outcome='no attempt';
 const send=async(url,init)=>{
   try{const response=await fetch(url,init);outcome=String(response.status);return response}
   catch(e){outcome=e.name;throw e}
 };
 await sendDue(env,Date.now(),send,async()=>'synthetic');
 return new Response(outcome);
},scheduled`);
let status=200,hits=0,target=0,leaks=0,auth=0;
const mf=make(src,async r=>{
 if(new URL(r.url).hostname!=='fcm.googleapis.com'){
   target++;
   if(r.headers.has('authorization')||r.body||new URL(r.url).search)leaks++;
   return new Response(null,{status:200});
 }
 hits++;
 if(r.headers.get('authorization')==='synthetic')auth++;
 if(status==='timeout'){await new Promise(r=>setTimeout(r,6800));return new Response(null,{status:200})}
 return new Response(null,{status,headers:status>=300&&status<400?{Location:'https://redirect.invalid/blocked'}:{}});
},{VAPID_JWK:'{}'});
try{
 const db=await setup(mf);
 console.log('workerd 1.20261210.1 Miniflare 5.20261210.1 2026-03-01 fetch_redirect_error started');
 for(status of [200,201,204,301,302,303,307,308,'timeout',404,410,503]){
  const id=crypto.randomUUID(),ep='https://fcm.googleapis.com/'+id;
  await db.prepare('DELETE FROM device').run();
  await db.prepare("INSERT INTO device (id,token_hash,endpoint,due,next_try,touched,epoch,revision,op_hash) VALUES(?, 'synthetic',?,1,1,1,2,4,'marker')").bind(id,ep).run();
  const start=Date.now(),prior=hits;
  const r=await mf.dispatchFetch('https://lab.invalid/');
  const outcome=await r.text();
  assert.equal(hits,prior+1);assert.equal(auth,hits);assert.equal(target,0);assert.equal(leaks,0);
  const x=await db.prepare('SELECT * FROM device').first();
  assert(x.id===id && x.endpoint===ep && x.token_hash==='synthetic' && x.epoch===2 && x.revision===4 && x.op_hash==='marker');
  const gone=[404,410].includes(status),retry=status==='timeout'||(status>=300&&!gone);
  assert.equal(x.expired,Number(gone));
  if(retry)assert(x.due===1 && x.next_try>=start+899000 && x.lease);
  else assert(x.due===null && x.next_try===null && x.lease===null);
  if(status==='timeout')assert(['TimeoutError','AbortError'].includes(outcome)&&Date.now()-start>=5900);
  else assert.equal(outcome,status>=300&&status<400?'TypeError':String(status));
  console.log(status,outcome,'target hits',target,'leaks',leaks,retry?'retry leased':gone?'expired protected':'ack cleared','PASS');
 }
} finally {await mf.dispose()}

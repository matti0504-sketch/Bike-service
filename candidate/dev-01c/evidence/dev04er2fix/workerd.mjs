// Independent package check, run via Node from the Miniflare dependency directory.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {migrate} from '../../dev04er2/migrate.mjs';
import {input,race} from '../../dev04er2/before.mjs';
const {Miniflare}=createRequire(resolve('package.json'))('miniflare');
for(const version of ['active','worker']){
  const origin='https://app.invalid',enrollment=crypto.randomUUID();
  const mf=new Miniflare({host:'127.0.0.1',port:0,modules:true,compatibilityDate:'2026-03-01',
    script:readFileSync(new URL('../../dev04er2/'+version+'.mjs',import.meta.url),'utf8'),
    bindings:{APP_ORIGIN:origin,ENROLLMENT:enrollment},outboundService:()=>new Response(null,{status:503}),
    d1Databases:['NOTICE_DB'],d1Persist:false});
  try{
    const db=await mf.getD1Database('NOTICE_DB');
    await db.exec(input.trim());
    if(version==='worker')await migrate(db);
    const id=crypto.randomUUID(),endpoint='https://fcm.googleapis.com/'+id;
    const token=crypto.randomUUID()+crypto.randomUUID();
    const put=data=>mf.dispatchFetch('https://scheduler.invalid/schedule',{method:'PUT',
      headers:{Origin:origin,Authorization:'Bearer '+token},body:JSON.stringify(data)});
    const read=()=>db.prepare('SELECT due FROM device').first();
    assert.equal((await put({id,endpoint,due:null,enrollment})).status,204);
    if(version==='worker'){
      const state=await (await put({id,v:2,op:'state'})).json();
      assert.equal((await put({id,endpoint,due:null,v:2,op:'rotate',epoch:1,revision:1,previous:state.op_hash})).status,200);
    }
    console.log('workerd D1',version);
    await race(put,(revision,due)=>version==='worker'?{id,endpoint,due,v:2,op:'set',epoch:1,revision}:{id,endpoint,due},version==='worker'?409:204,read);
  }finally{await mf.dispose()}
}

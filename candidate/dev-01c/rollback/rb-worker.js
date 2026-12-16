importScripts('/transition.js');
// Only accept the disabled W1 projection. No schedule, delivery or remote transport.
async function receive(event){
  const source=event.source, m=event.data;
  if(!source?.id || source.type!=='window' || !m || typeof m!=='object')return false;
  const page=new URL(source.url);
  if(page.origin!==self.location.origin || page.hostname!=='127.0.0.1')return false;
  if(m.type==='notice-version')return RB;
  if(m.type==='rb-activate' && ['/', '/index.html'].includes(page.pathname)){
    await self.skipWaiting();
    return true;
  }
  if(page.pathname!=='/rollback.html' || !['rb-bind','rb-w1'].includes(m.type))return false;
  return serialRB(async()=>{
    const s=await record('current');
    if(!s || !(await clients.get(source.id)))return false;
    const keys=Object.keys(m).sort().join();
    if(m.type==='rb-bind'){
      if(keys!=='grant,type'||s.mode!=='grant'||!s.grant||m.grant!==s.grant)return false;
      await record('current',{mode:'live',backup:s.backup,epoch:s.epoch,client:source.id,revision:0});
      return s.epoch;
    }
    if(keys!=='background,enabled,engine,epoch,items,profile,revision,schema,type' ||
       m.schema!==1 || m.engine!==RB || m.profile!=='guest' ||
       s.mode!=='live' || s.client!==source.id || !Number.isSafeInteger(m.epoch) ||
       m.epoch!==s.epoch || !Number.isSafeInteger(m.revision) || m.revision<=s.revision ||
       m.enabled!==false || m.background!==false || !Array.isArray(m.items) || m.items.length)return false;
    await record('current',{...s,revision:m.revision});
    return true;
  });
}
self.addEventListener('activate',event=>event.waitUntil(clients.claim()));
self.addEventListener('message',event=>{
  const port=event.ports[0];
  if(port)event.waitUntil(receive(event).then(value=>port.postMessage({ok:true,value}),
    ()=>port.postMessage({ok:false})));
});

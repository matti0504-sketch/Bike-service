// ADR-002, loopback only. No account data, push endpoints or credentials in the archive.
const RB = '138.0-RB1', CR = '139.1-CR4A/2/1', lockKey='bs_rb1';
const requireRB = ok => { if (!ok) throw Error('unconfirmed transition'); };
const serialRB = job => navigator.locks.request('bikeservice_cr_w2:guest',job);
function database(name='bs-controlled-rollback') {
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open(name);
    r.onupgradeneeded=()=>{
      if(name==='bs-controlled-rollback')r.result.createObjectStore('state');
      else r.transaction.abort();
    };
    r.onsuccess=()=>resolve(r.result);
    r.onerror=()=>reject(r.error);
  });
}
async function record(key,data,append=false) {
  const db=await database();
  try {
    return await new Promise((resolve,reject)=>{
      const t=db.transaction('state',data?'readwrite':'readonly',{durability:'strict'});
      const s=t.objectStore('state');
      const r=data?(append?s.add(data,key):s.put(data,key)):s.get(key);
      t.oncomplete=()=>resolve(r.result);
      t.onabort=()=>reject(t.error);
    });
  } finally {db.close();}
}
async function digestRB(data) {
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)));
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
}
async function ask(receiver,type,extra={}) {
  requireRB(receiver);
  const c=new MessageChannel();
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('timeout')),2500);
    c.port1.onmessage=e=>{
      clearTimeout(timer);
      c.port1.close();
      resolve(e.data?.ok && e.data.value);
    };
    receiver.postMessage({type,...extra},[c.port2]);
  });
}
async function controlled(version) {
  const sw=navigator.serviceWorker;
  const r=await sw.getRegistration();
  const a=r?.active;
  requireRB(a && await ask(a,'notice-version')===version && a===sw.controller &&
    a===r.active && a.state==='activated' && !r.waiting && !r.installing);
  return a;
}

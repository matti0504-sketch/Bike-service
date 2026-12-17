importScripts('./reminder-plan.js');

const db = new Promise((resolve, reject) => {
  const request = indexedDB.open('bikeservice-service-notices', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('notice');
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
let operations = Promise.resolve();
const enqueue = job => {
  const result = operations.then(job);
  operations = result.catch(() => {});
  return result;
};

async function store(key, ...values) {
  const database = await db;
  return new Promise((resolve, reject) => {
    const writing = values.length > 0;
    const transaction = database.transaction('notice', writing ? 'readwrite' : 'readonly');
    const records = transaction.objectStore('notice');
    const result = writing ? records.put(values[0], key) : records.get(key);
    // Commit the disabled legacy slot and its successor in one IDB transaction.
    for(const [name,value] of Object.entries(values[1]??{}))records.put(value,name);
    transaction.oncomplete = () => resolve(result.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

function pushKey(value) {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
}

async function remote(device, due, enrollment = '', send=fetch, force=false) {
  const signature = JSON.stringify([device.endpoint, due]);
  if (!force && !enrollment && signature === device.last) return;
  // A timeout can mean the PUT committed. Never deduplicate against an earlier ACK.
  if(device.last)await store('device',{...device,last:null});
  const response = await send(device.url, {
    method: 'PUT',
    headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + device.token},
    body: JSON.stringify({id: device.id, endpoint: device.endpoint, due, enrollment}),
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw Error('push');
  device.last = signature;
  await store('device', device);
}

// DEV-04E-R: only a worker-side loopback harness can supply this adapter.
// No message can install a transport. W2 never falls back to global fetch.
function scheduler(url) {
  const local=self.bsLocalScheduler;
  return local && local.url===url && typeof local.send==='function' &&
    new URL(self.registration.scope).hostname==='127.0.0.1' &&
    self.Notification?.permission==='granted' ? local : null;
}

async function reschedule(snapshot,force=false,adapter=null) {
  const device = await store('device');
  if (!device || (device.localOnly && !adapter)) return false;
  if(adapter && (adapter.url!==device.url || device.owner!==snapshot.profile))return false;
  const subscription = await (adapter??self.registration.pushManager).getSubscription();
  if(adapter && subscription && subscription.endpoint!==device.endpoint)return false;
  if (snapshot?.background && snapshot.enabled && !subscription) return false;
  const due = snapshot?.background && snapshot.enabled
    ? bsReminderPlan.next(snapshot.items, Date.now()) : null;
  if(adapter && scheduler(device.url)!==adapter)return false;
  await remote(device,due,'',adapter?adapter.send:fetch,force);
  if(adapter)return true;
  return Boolean(snapshot?.background && snapshot.enabled);
}

async function show(snapshot) {
  if (!snapshot?.enabled) return;
  const journal = await store('attempts') || {};
  const seen = await store('seen') || {};
  const links = await store('links') || {};
  const now = Date.now();
  const activeCycles = new Set(snapshot.items.map(item => JSON.stringify([snapshot.profile, item.cycle])));
  const expires = now - 400 * 86400000;
  for (const [key, record] of Object.entries(seen)) {
    if (record.at < expires && !activeCycles.has(key)) delete seen[key];
  }
  for (const [key, record] of Object.entries(links)) if (record.at < now - 7 * 86400000) delete links[key];

  const groups = new Map();
  for (const item of snapshot.items) {
    const phase = bsReminderPlan.current(item, now);
    const key = JSON.stringify([snapshot.profile, item.cycle]);
    if (!phase || !item.allowed[phase - 1] || phase <= (seen[key]?.phase || 0)) continue;
    const event=JSON.stringify([key,phase]);
    if(journal[event]?.count>=2)continue;
    if (!groups.has(item.bike)) groups.set(item.bike, []);
    groups.get(item.bike).push({item, phase, key, event});
  }

  for (const [bike, group] of groups) {
    const ticket = journal[group[0].event]?.ticket ?? crypto.randomUUID();
    for(const {event} of group) {
      const prior=journal[event];
      journal[event]={count:(prior?.count??0)+1,id:prior?.id??crypto.randomUUID(),ticket};
    }
    const phase = Math.max(...group.map(value => value.phase));
    links[ticket] = {profile: snapshot.profile, epoch:snapshot.epoch, bike,
      generation:snapshot.schema===2?snapshot.generation:null,
      service: group.length === 1 ? group[0].item.service : null, at: now};
    const tag = JSON.stringify([snapshot.profile, bike]);
    await store('links', links);
    // One retry at most, including a crash before the OS completes display.
    await store('attempts',journal);
    await self.registration.showNotification('BikeService', {
      body: snapshot.phases[phase - 1], tag,
      renotify:false, data: {ticket,events:group.map(x=>journal[x.event].id)}
    });
    for (const {key, phase} of group) seen[key] = {phase, at: now};
    await store('seen', seen);
    for(const {event} of group)delete journal[event];
    await store('attempts',journal);
  }
}

// The old worker reads only 'snapshot'. Keep that slot disabled throughout W2.
async function scheduleLocal(record,force=false) {
  const adapter=scheduler(record.url);
  if(!adapter || !record.projection)return false;
  try {
    if(!await reschedule(record.projection,force,adapter))return false;
    await store('localVersion',{...record,pending:false});
    return true;
  } catch {
    // IDB already holds the newest intent, including cancellation.
    return false;
  }
}

async function localUpdate(s,handoff) {
  const prior=await store('snapshot');
  if(!Number.isSafeInteger(s?.epoch) || s.epoch<1 || s.epoch<(prior?.epoch??0) ||
     !s.profile || typeof s.profile!=='string' || (prior?.epoch===s.epoch && prior.profile!==s.profile))return false;
  const previous=await store('localVersion');
  const same=previous?.epoch===s.epoch && previous.profile===s.profile;
  const valid=s.schema===2 && s.engine===1 && s.background===false && typeof s.enabled==='boolean' &&
    typeof s.generation==='string' && s.generation.length>0 && Number.isSafeInteger(s.revision) && s.revision>0 &&
    Number.isSafeInteger(s.sequence) && s.sequence>0 &&
    Array.isArray(s.phases) && s.phases.length===3 && s.phases.every(x=>typeof x==='string') &&
    Array.isArray(s.items) && s.items.every(item=>item && typeof item.cycle==='string' &&
      typeof item.bike==='string' && typeof item.service==='string' &&
      Array.isArray(item.allowed) && item.allowed.length===3 && item.allowed.every(x=>typeof x==='boolean') &&
      Array.isArray(item.timeline) && item.timeline.length>0 && item.timeline.every((step,i,a)=>
        Number.isSafeInteger(step?.at) && (!i || step.at>a[i-1].at) && [0,1,2,3].includes(step.phase)));
  if(same && (s.sequence<=previous.sequence || previous.retired?.includes(s.generation) ||
     (s.generation===previous.generation && s.revision<previous.revision)))return false;
  const disabled={epoch:s.epoch,profile:s.profile,enabled:false,background:false,items:[]};
  const seed=!valid || !same || previous.generation!==s.generation;
  if(!valid){
    await store('snapshot',disabled,{localVersion:previous?{...previous,enabled:false,projection:null,pending:false}:null,links:{}});
    for(const notice of await self.registration.getNotifications())notice.close();
    return false;
  }
  const retired=same?[...(previous.retired??[])]:[];
  if(same && seed)retired.push(previous.generation);
  const allow=handoff?.version===1 && handoff.hold===false &&
    typeof handoff.background==='boolean' && !!scheduler(handoff.url);
  const record={epoch:s.epoch,profile:s.profile,generation:s.generation,retired,
    revision:s.revision,sequence:s.sequence,enabled:s.enabled,
    url:allow?handoff.url:null,pending:allow,
    projection:allow?{...s,background:handoff.background}:null};
  const device=await store('device');
  const inherit=allow && prior?.profile===s.profile && prior.epoch===s.epoch &&
    prior.enabled && prior.background && device?.url===record.url && !device.owner;
  await store('snapshot',disabled,{localVersion:record,
    ...(seed || !allow || !s.enabled?{pairIntent:null}:{}),
    ...(inherit?{device:{...device,owner:s.profile}}:{}),
    ...(seed || !s.enabled?{links:{}}:{})});
  if(seed || !s.enabled){
    for(const notice of await self.registration.getNotifications())notice.close();
  }
  if(seed){
    const seen=await store('seen')||{};
    for(const item of s.items){
      const key=JSON.stringify([s.profile,item.cycle]);
      const phase=bsReminderPlan.current(item,Date.now());
      if(phase>(seen[key]?.phase??0))seen[key]={phase,at:Date.now()};
    }
    await store('seen',seen);
  }
  let scheduled=false;
  try {
    if(!seed)await show(s);
  } finally {
    if(allow)scheduled=await scheduleLocal(record,seed || previous.pending || !previous.projection);
  }
  return handoff ? scheduled : true;
}

async function update(snapshot) {
  const previous = await store('snapshot');
  if (!Number.isSafeInteger(snapshot?.epoch) || snapshot.epoch < (previous?.epoch || 0) ||
      snapshot.epoch === previous?.epoch && snapshot.profile !== previous.profile) return false;
  const local=await store('localVersion');
  if(local?.epoch===snapshot.epoch)return false;
  // W1 has no schema tag. Never interpret an unknown payload as W1.
  if ('schema' in snapshot || 'schemaVersion' in snapshot) {
    await store('snapshot',{epoch:snapshot.epoch,profile:snapshot.profile,enabled:false},
      {localVersion:null,links:{}});
    for (const notice of await self.registration.getNotifications()) notice.close();
    return false;
  }
  if ('revision' in snapshot && (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0)) return false;
  if (snapshot.epoch === previous?.epoch && previous.revision != null &&
      (snapshot.revision == null || snapshot.revision <= previous.revision)) return false;
  if (local || previous?.profile !== snapshot.profile || !snapshot.enabled) {
    await store('links',{});
    for (const notice of await self.registration.getNotifications()) notice.close();
  }
  await store('snapshot',snapshot,{localVersion:null,pairIntent:null});
  if(local && !snapshot.enabled)return false;
  await show(snapshot);
  return reschedule(snapshot,!!local);
}

// Local catalogue only. A worker's own fetch bypasses its fetch event.
// Never accept a URL, a release value or user records from the caller.
async function catalogueMarker(nonce,scope){
  if(typeof nonce!=='string' || !/^[a-f0-9-]{36}$/.test(nonce))return false;
  const url=new URL('service-core/catalogue-release.mjs',scope);
  url.searchParams.set('check',nonce);
  const response=await fetch(url,{cache:'no-store',credentials:'omit',mode:'same-origin',
    redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(4000)});
  if(response.status!==200 || response.url!==url.href || response.type!=='basic' ||
     Number(response.headers.get('Age')??0)!==0)return false;
  const match=/^export const release='([1-9][0-9]*-[a-f0-9]{64})';\n?$/.exec(await response.text());
  return match && {policy:'catalogue-network-v1',nonce,release:match[1]};
}

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('message', event => {
  if (!event.ports[0] || !event.source?.url) return;
  const sender = new URL(event.source.url);
  const scope = new URL(self.registration.scope);
  const loopback=sender.hostname==='127.0.0.1' && sender.origin===scope.origin && event.source.type==='window';
  const returning=loopback && sender.pathname==='/return.html';
  if (!returning && (sender.origin !== scope.origin || ![scope.pathname, scope.pathname + 'index.html'].includes(sender.pathname))) return;
  const {type, snapshot, config, code, profile, ticket} = event.data || {};
  if(type==='catalogue-network-v1'){
    if(returning || event.source.type!=='window' ||
       !['localhost','127.0.0.1','[::1]'].includes(scope.hostname))return;
    const port=event.ports[0];
    event.waitUntil(catalogueMarker(event.data.nonce,scope).then(
      result=>port.postMessage(result),()=>port.postMessage(false)));
    return;
  }
  const job = enqueue(async () => {
    if(type==='notice-version')return '139.1-CR4A/2/1';
    if(loopback && returning && type==='rb-resume'){
      await store('rollback',false);
      return true;
    }
    if(returning)return false;
    if(loopback && type==='rb-stop'){
      // A paired R2 laboratory cannot enter RB1 on a local stop alone.
      // No page message installs the laboratory transport.
      if(await store('r2Bound') || await store('r2') || await store('r2Transition')){
        if(!await store('r2Transition'))await store('r2Transition',{phase:'stop'});
        if(await self.bsLocalScheduler?.cancelForRB?.()!==true)return false;
      }
      await store('rollback',true);
      await store('rbClients',(await clients.matchAll({includeUncontrolled:true})).map(c=>c.id));
      const prior=await store('snapshot');
      await store('snapshot',{epoch:prior?.epoch||0,profile:prior?.profile,enabled:false,background:false,items:[]});
      await store('localVersion',null,{pairIntent:null});
      await store('links',{});
      return true;
    }
    if(loopback && (await store('r2Transition') || await store('rollback') || (await store('rbClients'))?.includes(event.source.id)))return false;
    if(type==='notice-schedule-version')return self.bsLocalScheduler ? 1 : false;
    if(type==='notice-local')return localUpdate(snapshot,event.data.handoff);
    if (type === 'update') return update(snapshot);
    const legacy = await store('snapshot');
    const version=await store('localVersion');
    if(version && (legacy?.enabled || legacy?.epoch!==version.epoch || legacy.profile!==version.profile))return false;
    const active=version?.projection??legacy;
    if (type === 'target') {
      const target = (await store('links') || {})[ticket];
      const available=version?version.enabled:active?.enabled;
      return available && (target?.generation??null)===(version?.generation??null) && target?.profile === active.profile && target.epoch===active.epoch ? target : null;
    }
    if(type==='notice-retry'){
      if(!version?.pending || !version.projection || version.profile!==profile ||
         version.epoch!==event.data.epoch || version.sequence!==event.data.sequence ||
         version.generation!==event.data.generation)return false;
      return scheduleLocal(version,true);
    }
    if (type !== 'pair' || !active?.enabled || active.profile !== profile) return false;
    const adapter=version && scheduler(version.url);
    if(version && (!adapter || !active.background || config.url!==version.url ||
       event.data.epoch!==version.epoch || event.data.sequence!==version.sequence ||
       event.data.generation!==version.generation))return false;
    const url = new URL(config.url);
    if (url.protocol !== 'https:' || !config.publicKey) throw Error('push');
    const existing = await store('device');
    if (existing && (existing.url !== url.href || (existing.localOnly && !adapter))) throw Error('push');
    const subscription = adapter ? await adapter.subscribe() : await self.registration.pushManager.subscribe({
      userVisibleOnly: true, applicationServerKey: pushKey(config.publicKey)
    });
    const pending=adapter && await store('pairIntent');
    const reuse=pending && pending.owner===profile && pending.url===url.href &&
      pending.epoch===version.epoch && pending.generation===version.generation &&
      pending.endpoint===subscription.endpoint;
    const device = {...(existing || (reuse && pending) ||
      {id:crypto.randomUUID(),token:crypto.randomUUID()+crypto.randomUUID()}),
      owner:profile,url:url.href,endpoint:subscription.endpoint,
      ...(adapter?{localOnly:true,epoch:version.epoch,generation:version.generation}:{})};
    const due = bsReminderPlan.next(active.items, Date.now());
    if(adapter && scheduler(version.url)!==adapter)return false;
    if(adapter && !existing)await store('pairIntent',device);
    await remote(device,due,code,adapter?adapter.send:fetch,true);
    if(adapter)await store('localVersion',{...version,pending:false},{pairIntent:null});
    return true;
  });
  event.waitUntil(job.then(
    value => event.ports[0].postMessage({ok: true, value}),
    () => event.ports[0].postMessage({ok: false})
  ));
});

self.addEventListener('push', event => event.waitUntil(enqueue(async () => {
  const snapshot = await store('snapshot');
  if (await store('rollback') || await store('r2Transition'))return;
  const version=await store('localVersion');
  if(version){
    const s=version.projection;
    if(!s || !scheduler(version.url) || snapshot?.enabled || snapshot?.epoch!==s.epoch ||
       snapshot.profile!==s.profile || version.generation!==s.generation)return;
    const pending={...version,pending:true};
    await store('localVersion',pending);
    try {
      if(s.enabled && s.background)await show(s);
    } finally {
      await scheduleLocal(pending,true);
    }
    return;
  }
  if (!snapshot?.background || !snapshot.enabled) return;
  try { await show(snapshot); } finally { await reschedule(snapshot,true); }
})));

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const ticket = event.notification.data?.ticket;
  if (!ticket) return;
  event.waitUntil(self.clients.openWindow(new URL('#reminder=' + encodeURIComponent(ticket), self.registration.scope)));
});

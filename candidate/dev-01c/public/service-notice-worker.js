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
    transaction.oncomplete = () => resolve(result.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

function pushKey(value) {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
}

async function remote(device, due, enrollment = '') {
  const signature = JSON.stringify([device.endpoint, due]);
  if (!enrollment && signature === device.last) return;
  const response = await fetch(device.url, {
    method: 'PUT',
    headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + device.token},
    body: JSON.stringify({id: device.id, endpoint: device.endpoint, due, enrollment}),
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw Error('push');
  device.last = signature;
  await store('device', device);
}

async function reschedule(snapshot) {
  const device = await store('device');
  if (!device) return false;
  const subscription = await self.registration.pushManager.getSubscription();
  if (snapshot?.background && snapshot.enabled && !subscription) return false;
  const due = snapshot?.background && snapshot.enabled
    ? bsReminderPlan.next(snapshot.items, Date.now()) : null;
  await remote(device, due);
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
async function localUpdate(s) {
  const prior=await store('snapshot');
  if(!Number.isSafeInteger(s?.epoch) || s.epoch<1 || s.epoch<(prior?.epoch??0) ||
     !s.profile || typeof s.profile!=='string' || (prior?.epoch===s.epoch && prior.profile!==s.profile))return false;
  const previous=await store('localVersion');
  const same=previous?.epoch===s.epoch && previous.profile===s.profile;
  const valid=s.schema===2 && s.engine===1 && s.background===false && typeof s.enabled==='boolean' &&
    typeof s.generation==='string' && Number.isSafeInteger(s.revision) && s.revision>0 &&
    Number.isSafeInteger(s.sequence) && s.sequence>0 &&
    Array.isArray(s.phases) && s.phases.length===3 && s.phases.every(x=>typeof x==='string') &&
    Array.isArray(s.items) && s.items.every(item=>item && typeof item.cycle==='string' &&
      typeof item.bike==='string' && typeof item.service==='string' &&
      Array.isArray(item.allowed) && item.allowed.length===3 && item.allowed.every(x=>typeof x==='boolean') &&
      Array.isArray(item.timeline) && item.timeline.length>0 && item.timeline.every((step,i,a)=>
        Number.isSafeInteger(step?.at) && (!i || step.at>a[i-1].at) && [0,1,2,3].includes(step.phase)));
  if(valid && same && (s.sequence<=previous.sequence ||
     (s.generation===previous.generation && s.revision<previous.revision)))return false;
  await store('snapshot',{epoch:s.epoch,profile:s.profile,enabled:false,background:false,items:[]});
  const seed=!valid || !same || previous.generation!==s.generation;
  if(seed || !s.enabled){
    await store('links',{});
    for(const notice of await self.registration.getNotifications())notice.close();
  }
  if(!valid){
    if(previous)await store('localVersion',{...previous,enabled:false});
    return false;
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
  await store('localVersion',{epoch:s.epoch,profile:s.profile,generation:s.generation,
    revision:s.revision,sequence:s.sequence,enabled:s.enabled});
  if(!seed)await show(s);
  return true;
}

async function update(snapshot) {
  const previous = await store('snapshot');
  if (!Number.isSafeInteger(snapshot?.epoch) || snapshot.epoch < (previous?.epoch || 0) ||
      snapshot.epoch === previous?.epoch && snapshot.profile !== previous.profile) return false;
  const local=await store('localVersion');
  if(local?.epoch===snapshot.epoch && snapshot.enabled)return false;
  // W1 has no schema tag. Never interpret an unknown payload as W1.
  if ('schema' in snapshot || 'schemaVersion' in snapshot) {
    if(local)await store('localVersion',{...local,enabled:false});
    await store('snapshot', {epoch:snapshot.epoch, profile:snapshot.profile, enabled:false});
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
  await store('localVersion',null);
  await store('snapshot', snapshot);
  await show(snapshot);
  return reschedule(snapshot);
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
      await store('rollback',true);
      await store('rbClients',(await clients.matchAll({includeUncontrolled:true})).map(c=>c.id));
      const prior=await store('snapshot');
      await store('snapshot',{epoch:prior?.epoch||0,profile:prior?.profile,enabled:false,background:false,items:[]});
      await store('localVersion',null);
      await store('links',{});
      return true;
    }
    if(loopback && (await store('rollback') || (await store('rbClients'))?.includes(event.source.id)))return false;
    if(type==='notice-local')return localUpdate(snapshot);
    if (type === 'update') return update(snapshot);
    const active = await store('snapshot');
    if (type === 'target') {
      const target = (await store('links') || {})[ticket];
      const local=await store('localVersion');
      const available=active?.enabled || (local?.enabled && active?.profile===local.profile && active.epoch===local.epoch);
      return available && (target?.generation??null)===(local?.generation??null) && target?.profile === active.profile && target.epoch===active.epoch ? target : null;
    }
    if (type !== 'pair' || !active?.enabled || active.profile !== profile) return false;
    const url = new URL(config.url);
    if (url.protocol !== 'https:' || !config.publicKey) throw Error('push');
    const existing = await store('device');
    if (existing && existing.url !== url.href) throw Error('push');
    const subscription = await self.registration.pushManager.subscribe({
      userVisibleOnly: true, applicationServerKey: pushKey(config.publicKey)
    });
    const device = {...(existing || {id: crypto.randomUUID(), token: crypto.randomUUID() + crypto.randomUUID()}),
      url: url.href, endpoint: subscription.endpoint};
    const due = bsReminderPlan.next(active.items, Date.now());
    await remote(device, due, code);
    return true;
  });
  event.waitUntil(job.then(
    value => event.ports[0].postMessage({ok: true, value}),
    () => event.ports[0].postMessage({ok: false})
  ));
});

self.addEventListener('push', event => event.waitUntil(enqueue(async () => {
  const snapshot = await store('snapshot');
  if (await store('rollback'))return;
  if (!snapshot?.background || !snapshot.enabled) return;
  await show(snapshot);
  await reschedule(snapshot);
})));

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const ticket = event.notification.data?.ticket;
  if (!ticket) return;
  event.waitUntil(self.clients.openWindow(new URL('#reminder=' + encodeURIComponent(ticket), self.registration.scope)));
});

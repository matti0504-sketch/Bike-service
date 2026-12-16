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
    if (!groups.has(item.bike)) groups.set(item.bike, []);
    groups.get(item.bike).push({item, phase, key});
  }

  for (const [bike, group] of groups) {
    const ticket = crypto.randomUUID();
    const phase = Math.max(...group.map(value => value.phase));
    links[ticket] = {profile: snapshot.profile, bike,
      service: group.length === 1 ? group[0].item.service : null, at: now};
    const tag = JSON.stringify([snapshot.profile, bike]);
    await store('links', links);
    await self.registration.showNotification('BikeService', {
      body: snapshot.phases[phase - 1], tag,
      data: {ticket}
    });
    for (const {key, phase} of group) seen[key] = {phase, at: now};
    await store('seen', seen);
  }
}

async function update(snapshot) {
  const previous = await store('snapshot');
  if (!Number.isSafeInteger(snapshot?.epoch) || snapshot.epoch < (previous?.epoch || 0) ||
      snapshot.epoch === previous?.epoch && snapshot.profile !== previous.profile) return false;
  // W1 has no schema tag. Never interpret an unknown payload as W1.
  if ('schema' in snapshot || 'schemaVersion' in snapshot) {
    await store('snapshot', {epoch:snapshot.epoch, profile:snapshot.profile, enabled:false});
    for (const notice of await self.registration.getNotifications()) notice.close();
    return false;
  }
  if ('revision' in snapshot && (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0)) return false;
  if (snapshot.epoch === previous?.epoch && previous.revision != null &&
      (snapshot.revision == null || snapshot.revision <= previous.revision)) return false;
  if (previous?.profile !== snapshot.profile || !snapshot.enabled) {
    for (const notice of await self.registration.getNotifications()) notice.close();
  }
  await store('snapshot', snapshot);
  await show(snapshot);
  return reschedule(snapshot);
}

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('message', event => {
  if (!event.ports[0] || !event.source?.url) return;
  const sender = new URL(event.source.url);
  const scope = new URL(self.registration.scope);
  if (sender.origin !== scope.origin || ![scope.pathname, scope.pathname + 'index.html'].includes(sender.pathname)) return;
  const {type, snapshot, config, code, profile, ticket} = event.data || {};
  const job = enqueue(async () => {
    if (type === 'update') return update(snapshot);
    const active = await store('snapshot');
    if (type === 'target') {
      const target = (await store('links') || {})[ticket];
      return active?.enabled && target?.profile === active.profile ? target : null;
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

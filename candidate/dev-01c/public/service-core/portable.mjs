/** ADR-001. The receipt is supplied by the user from a separate channel.
 * SHA-256 binds exact bytes. It neither authenticates a person nor encrypts. */
import {check,checkJSON,validateImport} from './migration-local.mjs';

const encoder=new TextEncoder();
const limit=64*1024*1024;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const rawHash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
  n=>n.toString(16).padStart(2,'0')).join('');

export async function serializeExport(box) {
  const bytes=encoder.encode(JSON.stringify(box));
  check(bytes.length<=limit,'invalidCopy');
  const hash=await rawHash(bytes);
  const {schema,exportId}=box.payload;
  return {bytes,hash,receipt:['BS-W2',schema,exportId,hash].join(':')};
}

export async function decodeBackup(bytes,receipt,profileId,registered) {
  check(bytes instanceof Uint8Array && bytes.length && bytes.length<=limit,'invalidCopy');
  const hash=await rawHash(bytes);
  const portable=receipt!==undefined;
  let id;
  if (portable) {
    check(typeof receipt==='string' && receipt.trim(),'noReceipt');
    const parts=receipt.trim().split(':');
    check(parts.length===4 && parts[0]==='BS-W2','noReceipt');
    check(parts[1]==='2','unknownSchema');
    id=parts[2];
    check(uuid.test(id),'badId');
    check(hash===parts[3],'badHash');
  }
  const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
  const box=JSON.parse(raw);
  checkJSON(box);
  const p=box?.payload;
  check(p?.schema===2,'unknownSchema');
  check(p.profileId===profileId,'wrongOwner');
  if (portable) check(p.exportId===id,'badId');
  if (p.exportId!==undefined) check(uuid.test(p.exportId),'badId');
  // Pre-ADR exports have only a local payload pin. Modern local exports also
  // require a byte-for-byte match. Never read a receipt from the envelope.
  if (!portable) check(await registered(box,hash),'noReceipt');
  check(JSON.stringify(box)===raw && Object.keys(box).length===2 &&
    Object.keys(p).every(k=>['schema','profileId','migration','copy','current','exportId'].includes(k)),'invalidCopy');
  return box;
}

export function validateData(data,preferenceKeys) {
  for (const w1 of [data.current,data.migration.payload.w1,data.copy.payload.w1]) {
    check(w1.syncEnabled===false && Object.keys(w1).length===5 &&
      Object.keys(w1.prefs).length===preferenceKeys.length,'invalidCopy');
    for (const key of preferenceKeys) {
      const v=w1.prefs[key];
      check(v===null || typeof v==='string','invalidPreference');
      if (v && key!==preferenceKeys[0]) checkJSON(JSON.parse(v));
    }
    for (const options of [w1.distance,w1.lead])
      check(options && typeof options==='object' && !Array.isArray(options),'invalidCopy');
    validateImport(JSON.parse(w1.data));
  }
  const head=data.copy.payload;
  check(head.model.autoApply===false && head.revision===head.ops.length+1,'invalidHistory');
  const garage=JSON.parse(data.current.data);
  for (const bike of head.model.bikes) {
    const b=garage.bikes[bike.bikeId];
    const plans=new Map(bike.plans.map(item=>[item.plan.planId,item.plan]));
    check(b && plans.size===bike.plans.length && b.services.every(s=>plans.has(s.id)),'invalidPlan');
    const revisions=new Map();
    const mounts=new Set();
    for (const e of bike.history.revisions) {
      check(e.profileId===head.profileId && e.bikeId===b.id &&
        e.revision===(revisions.get(e.id)??0)+1,'invalidHistory');
      revisions.set(e.id,e.revision);
      if (e.kind==='mount') mounts.add(e.mountId);
      if (e.mountId) check(mounts.has(e.mountId),'unknownMount');
      for (const scope of e.scopes??[]) {
        const plan=plans.get(scope.planId);
        check(plan && scope.actionId===plan.actionId && scope.scopeId===plan.scopeId &&
          scope.confirmed===true && (e.legacy || Number.isSafeInteger(scope.planRevision) &&
          scope.planRevision>0 && scope.planRevision<=head.revision),'scopeMismatch');
      }
    }
  }
}

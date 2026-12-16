/** C-R.2 local only. A Web Lock covers all cooperating tabs. The intent
 * bridges the two independent transaction domains (W1 and IndexedDB). */
import {check, checkJSON, materialize} from './migration-local.mjs';
import {isTimeZone} from './units-calendar.mjs';

const garageKey='bikeservice_public_v1';
const preferenceKeys=['bikeservice_language_v1','bikeservice_regional_v1','bikeservice_notice_preferences'];
const json=JSON.stringify;
const same=(a,b)=>json(a)===json(b);
const operationId=id=>typeof id==='string' && /^[a-zA-Z0-9._-]{1,160}$/.test(id);

async function digest(value) {
  const bytes=new TextEncoder().encode(json(value));
  const result=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(result),n=>n.toString(16).padStart(2,'0')).join('');
}

async function seal(value) {
  const payload=JSON.parse(json(value));
  checkJSON(payload);
  return {payload,sha256:await digest(payload)};
}

function open(name) {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(name,1);
    req.onupgradeneeded=()=>req.result.createObjectStore('local');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>resolve(req.result);
  });
}

// Never await a hash or a user callback inside an IndexedDB transaction.
// Only oncomplete is a successful local commit, never request.onsuccess.
function batch(db,actions) {
  return new Promise((resolve,reject)=>{
    const writing=actions.some(([type])=>type!=='get');
    const tx=db.transaction('local',writing?'readwrite':'readonly',{durability:'strict'});
    const store=tx.objectStore('local');
    const requests=[];
    let cause;
    tx.onabort=()=>reject(cause ?? tx.error ?? new Error('transactionAborted'));
    tx.oncomplete=()=>resolve(requests.map(r=>r.result));
    try {
      for (const [type,key,value] of actions) {
        requests.push(type==='get'||type==='delete'?store[type](key):store[type](value,key));
      }
    } catch (error) {
      cause=error;
      tx.abort();
    }
  });
}

function readW1(uid) {
  const profile=uid===null?null:JSON.parse(localStorage.getItem('bikeservice_profile_v2:'+uid));
  if (uid!==null) check(profile?.prefs && profile.sync?.base,'missingProfile');
  const data=profile?profile.data:localStorage.getItem(garageKey);
  const prefs=Object.fromEntries(preferenceKeys.map(k=>[k,profile?profile.prefs[k]??null:localStorage.getItem(k)]));
  for (const [k,v] of Object.entries(prefs)) {
    check(v===null || typeof v==='string','invalidPreference');
    if (v && k!==preferenceKeys[0]) checkJSON(JSON.parse(v));
  }
  const options=JSON.parse(localStorage.getItem('bikeservice_service_notice_options_v1:'+(uid??'guest')) ?? '{}');
  const distance=options?.distance ?? {};
  check(distance && typeof distance==='object' && !Array.isArray(distance),'invalidDistanceSettings');
  // No authentication records, device identity, permission or push subscription.
  return {data,prefs,distance,lead:options?.lead??{},syncEnabled:profile?.sync?.enabled===true};
}

function writeGarage(uid,data) {
  if (uid===null) localStorage.setItem(garageKey,data);
  else {
    const key='bikeservice_profile_v2:'+uid;
    const profile=JSON.parse(localStorage.getItem(key));
    profile.data=data;
    localStorage.setItem(key,json(profile));
  }
}

function assemble(source,zone,ops,firstId) {
  const {profileId,w1}=source;
  const {model,data}=materialize(profileId,w1,zone,ops);
  const records=[];
  const revision=ops.length+1;
  const opId=ops.at(-1)?.id??firstId;
  function add(kind,bikeId,id,value,deleted=false) {
    const record={schema:2,key:JSON.stringify([kind,bikeId,id]),kind,bikeId,id,revision,opId,
      deleted,updatedAt:null,data:deleted?{}:value};
    check(new TextEncoder().encode(json(record)).length<=60000,'recordLimit');
    records.push(record);
  }
  add('calendarPrefs',null,'zone',{timeZone:model.timeZone,confirmed:true});
  for (const bike of model.bikes) {
    for (const item of bike.plans) add('plan',bike.bikeId,item.plan.planId,item);
    const latest=new Map(bike.history.revisions.map(e=>[e.id,e]));
    const projected=new Map(bike.projection.rows.map(r=>[r.original.id,r.projected]));
    for (const e of latest.values()) {
      add(e.kind==='mount'?'mount':'eventExtension',bike.bikeId,e.id,
        {event:e,projected:projected.get(e.id)},e.deleted);
    }
  }
  return {schema:2,profileId,revision,firstId,zone,ops,records,model,w1:{...w1,data}};
}

/** uid must be null (guest) or the exact account identifier. currentUid is
 * supplied by the session owner and rechecked after asynchronous boundaries. */
export function localStore(uid,currentUid) {
  check(uid===null || (typeof uid==='string' && uid.length>0 && uid.length<=128 && uid!=='guest'),'profile');
  const profileId=uid===null?'guest':'uid:'+uid;
  const name='bikeservice_cr_w2:'+profileId;
  function guard() { check(currentUid()===uid,'profileChanged'); }
  const live=()=>{ guard(); return readW1(uid); };
  async function locked(action) {
    guard();
    check(navigator.locks && crypto.subtle,'storageUnavailable');
    return navigator.locks.request(name,async()=>{
      guard();
      const db=await open(name);
      try {
        guard();
        const result=await action(db);
        guard();
        return result;
      } finally { db.close(); }
    });
  }
  const get=async(db,key)=>(await batch(db,[['get',key]]))[0];

  async function unpack(box) {
    check(box && Object.keys(box).length===2 && box.payload?.profileId===profileId,'invalidCopy');
    checkJSON(box.payload);
    check(box.sha256===await digest(box.payload),'integrity');
    check(box.payload.schema===2,'unknownSchema');
    return box.payload;
  }

  async function migrationCopy(db) {
    const [backup,stamp]=await batch(db,[['get','migration'],['get','migrationStamp']]);
    if (backup===undefined && stamp===undefined) return null;
    if (backup?.sha256===stamp && stamp && await digest(backup.payload)===stamp) return backup;
    const mirror=await get(db,'migrationMirror');
    check(stamp && mirror?.sha256===stamp && await digest(mirror.payload)===stamp,'damagedMigration');
    return mirror;
  }

  async function sourceFor(db) {
    const source=await unpack(await migrationCopy(db));
    check(source.w1 && typeof source.w1.data==='string','invalidCopy');
    return source;
  }

  async function verify(db,box) {
    const value=await unpack(box);
    const source=await sourceFor(db);
    check(operationId(value.firstId) && Array.isArray(value.ops),'invalidHistory');
    const seen=new Set([value.firstId]);
    for (const op of value.ops) {
      check(operationId(op.id) && !seen.has(op.id) && Object.keys(op).length===2,'invalidOperation');
      seen.add(op.id);
    }
    const rebuilt=assemble(source,value.zone,value.ops,value.firstId);
    check(same(value,rebuilt),'projectionMismatch');
    return value;
  }

  async function journalFor(db) {
    const [journal,pin]=await batch(db,[['get','pending'],['get','pendingStamp']]);
    if (journal===undefined && pin===undefined) return null;
    check(pin && journal?.sha256===pin,'damagedIntent');
    return journal;
  }

  async function active(db) {
    const [box,stamp]=await batch(db,[['get','head'],['get','stamp']]);
    if (box===undefined && stamp===undefined) return null;
    if (box?.payload?.schema!==2 && box?.payload?.profileId===profileId) {
      // Preserve the unknown version without interpreting it or replacing head.
      await batch(db,[['put','unknown:'+await digest(box),box]]);
      throw Error('unknownSchema');
    }
    check(stamp && box?.sha256===stamp,'damagedHead');
    return verify(db,box);
  }

  function view(head) {
    return head && {profileId,revision:head.revision,model:head.model,records:head.records};
  }

  async function finish(db,journal) {
    const intent=await unpack(journal);
    check(journal.sha256===await get(db,'pendingStamp'),'damagedIntent');
    const head=await active(db);
    const next=await verify(db,intent.next);
    const previous=head?.w1??(await sourceFor(db)).w1;
    check(intent.baseRevision===(head?.revision??0) && next.revision===intent.baseRevision+1 &&
      intent.before===await digest(previous) && intent.after===await digest(next.w1),'journalMismatch');
    if (head) check(head.zone===next.zone && head.firstId===next.firstId &&
      same(head.ops,next.ops.slice(0,-1)),'journalFork');
    const current=live();
    if (!same(current,next.w1)) {
      check(same(current,previous),'w1Conflict');
      // One synchronous W1 write. Preferences and the account sync envelope stay intact.
      writeGarage(uid,next.w1.data);
    }
    check(same(live(),next.w1),'w1Conflict');
    const writes=[['put','head',intent.next],['put','stamp',intent.next.sha256],
      ['put','lastGood',intent.next],['delete','pending'],['delete','pendingStamp']];
    await batch(db,writes);
    check(same(live(),next.w1),'w1Conflict');
    return view(next);
  }

  async function stage(db,previous,next) {
    const box=await seal(next);
    const journal=await seal({schema:2,profileId,baseRevision:next.revision-1,
      before:await digest(previous),after:await digest(next.w1),next:box});
    check(same(live(),previous),'w1Conflict');
    await batch(db,[['add','pending',journal],['add','pendingStamp',journal.sha256]]);
    return finish(db,journal);
  }

  return Object.freeze({
    preview(timeZone) {
      const w1=live();
      const {model}=materialize(profileId,w1,timeZone);
      return {model,photos:Object.values(JSON.parse(w1.data).bikes).filter(b=>b.photo).length};
    },
    migrate({id,timeZone,confirmed}) {
      return locked(async db=>{
        check(confirmed===true && isTimeZone(timeZone) && operationId(id),'confirmZone');
        check(!await journalFor(db),'recoveryRequired');
        const head=await active(db);
        const w1=live();
        if (head) {
          check(same(head.w1,w1),'w1Conflict');
          check(head.model.timeZone===timeZone,'zoneChangeRequired');
          return view(head);
        }
        let backup=await migrationCopy(db);
        if (!backup) {
          checkJSON(JSON.parse(w1.data));
          checkJSON(w1);
          backup=await seal({schema:2,profileId,w1});
          guard();
          await batch(db,[['add','migration',backup],['add','migrationMirror',backup],
            ['add','migrationStamp',backup.sha256]]);
        }
        const source=await sourceFor(db);
        check(same(source.w1,w1),'w1Conflict');
        return stage(db,w1,assemble(source,timeZone,[],id));
      });
    },
    read() {
      return locked(async db=>{
        check(!await journalFor(db),'recoveryRequired');
        const head=await active(db);
        if (head) check(same(live(),head.w1),'w1Conflict');
        return view(head);
      });
    },
    commit(request) {
      const input=structuredClone(request);
      return locked(async db=>{
        checkJSON(input);
        const {id,expectedRevision,change}=input;
        check(input.profileId===profileId && operationId(id) && Number.isSafeInteger(expectedRevision),'operation');
        check(!await journalFor(db),'recoveryRequired');
        const head=await active(db);
        check(head && same(live(),head.w1),'w1Conflict');
        const existing=head.ops.find(op=>op.id===id);
        if (existing) {
          check(same(existing.change,change),'operationCollision');
          return view(head);
        }
        check(id!==head.firstId && expectedRevision===head.revision,'revisionConflict');
        const next=assemble(await sourceFor(db),head.zone,[...head.ops,{id,change}],head.firstId);
        return stage(db,head.w1,next);
      });
    },
    resume() {
      return locked(async db=>{
        const pending=await journalFor(db);
        if (pending) return finish(db,pending);
        const head=await active(db);
        if (head) check(same(live(),head.w1),'w1Conflict');
        return view(head);
      });
    },
    // Safe cancellation only if W1 has never advanced past the recorded
    // input. Keep the abandoned intent available for manual recovery.
    cancelPending(confirmedDigest) {
      return locked(async db=>{
        const pending=await journalFor(db);
        const intent=await unpack(pending);
        check(pending.sha256===confirmedDigest && confirmedDigest===await get(db,'pendingStamp'),'confirmIntent');
        const head=await active(db);
        const before=head?.w1??(await sourceFor(db)).w1;
        check(await digest(before)===intent.before && same(live(),before),'w1Conflict');
        await batch(db,[['put','abandoned:'+confirmedDigest,pending],['delete','pending'],['delete','pendingStamp']]);
        return view(head);
      });
    },
    abandoned(hash) {
      return locked(async db=>{
        const pending=await get(db,'abandoned:'+hash);
        check(pending?.sha256===hash,'unknownIntent');
        return unpack(pending);
      });
    },
    // The local recovery copy stays bound to this installation. A user-supplied
    // checksum alone is never sufficient authorization to restore a snapshot.
    recovery() {
      return locked(async db=>{
        const migration=await migrationCopy(db);
        const copy=await get(db,'lastGood');
        const pending=await journalFor(db);
        if (migration) await unpack(migration);
        if (copy) {
          check(copy.sha256===await get(db,'stamp'),'damagedCopy');
          await verify(db,copy);
        }
        if (pending) {
          const intent=await unpack(pending);
          check(pending.sha256===await get(db,'pendingStamp'),'damagedIntent');
          await verify(db,intent.next);
        }
        return {migration,copy,pending,live:live()};
      });
    },
    repair(candidate) {
      const box=structuredClone(candidate);
      return locked(async db=>{
        check(!await journalFor(db),'recoveryRequired');
        const stamp=await get(db,'stamp');
        check(stamp && box?.sha256===stamp,'untrustedCopy');
        const state=await verify(db,box);
        const old=await get(db,'head');
        if (old?.payload?.schema!=null) check(old.payload.schema===2,'unknownSchema');
        check(same(live(),state.w1),'w1Conflict');
        await batch(db,[['put','head',box],['put','lastGood',box]]);
        return view(state);
      });
    }
  });
}

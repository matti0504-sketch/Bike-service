/** C-R.2 local only. A Web Lock covers all cooperating tabs. The intent
 * bridges the two independent transaction domains (W1 and IndexedDB). */
import {binding,currentBinding} from './catalogue.mjs';
import {reviewPlans} from './plan-change.mjs';
import {check, checkJSON, materialize, validateImport, priorMount} from './migration-local.mjs';
import {decodeBackup,serializeExport,validateData} from './portable.mjs';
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

function accountProfile(key) {
  const raw=localStorage.getItem(key);
  return raw===null?{data:null,prefs:{},sync:{enabled:false,base:{},last:null,cursor:null}}:JSON.parse(raw);
}

function readW1(uid) {
  const profile=uid===null?null:accountProfile('bikeservice_profile_v2:'+uid);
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
  if (uid===null) { if (data===null) localStorage.removeItem(garageKey); else localStorage.setItem(garageKey,data); }
  else {
    const key='bikeservice_profile_v2:'+uid;
    const profile=accountProfile(key);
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
export function localStore(uid,currentUid,verifyOwner=async()=>false) {
  check(uid===null || (typeof uid==='string' && uid.length>0 && uid.length<=128 && uid!=='guest'),'profile');
  const profileId=uid===null?'guest':'uid:'+uid;
  const name='bikeservice_cr_w2:'+profileId;
  function guard() { check(!globalThis.bsRollbackBlocked?.() && currentUid()===uid,'profileChanged'); }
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
        if (result?.model && result.revision) {
          const epoch=await get(db,'epoch');
          if (epoch) result.epoch=epoch;
        }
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

  async function verify(db,box,external) {
    const value=await unpack(box);
    const source=external??await sourceFor(db);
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
    check(!await get(db,'swap') && !await get(db,'swapStamp'),'recoveryRequired');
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

  function review(head,source) {
    return reviewPlans(head.model,JSON.parse(head.w1.data),JSON.parse(source.w1.data),head.ops);
  }

  function view(head) {
    return head && {profileId,garage:head.w1.data,revision:head.revision,model:head.model,records:head.records};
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
    if (!matches(current,next.w1)) {
      check(matches(current,previous),'w1Conflict');
      // One synchronous W1 write. Preferences and the account sync envelope stay intact.
      writeGarage(uid,next.w1.data);
    }
    check(matches(live(),next.w1),'w1Conflict');
    const writes=[['put','head',intent.next],['put','stamp',intent.next.sha256],
      ['put','lastGood',intent.next],['delete','pending'],['delete','pendingStamp']];
    await batch(db,writes);
    check(matches(live(),next.w1),'w1Conflict');
    return view(next);
  }

  async function stage(db,previous,next,request) {
    const box=await seal(next);
    const journal=await seal({schema:2,profileId,baseRevision:next.revision-1,
      before:await digest(previous),after:await digest(next.w1),next:box});
    // Check at the journal boundary, after replay and hashing, under the W2 lock.
    if(request?.change.kind==='planV1')
      check(await currentBinding(request.change,profileId,request.epoch),'catalogueUnavailable');
    check(matches(live(),previous),'w1Conflict');
    await batch(db,[['add','pending',journal],['add','pendingStamp',journal.sha256]]);
    return finish(db,journal);
  }

  // Preferences can be changed independently by the original settings UI.
  // Never silently accept a changed garage, observation or cloud session.
  function matches(a,b) {
    return a.data===b.data && same(a.distance,b.distance) && a.syncEnabled===b.syncEnabled;
  }

  async function snapshot(db) {
    check(!await journalFor(db),'recoveryRequired');
    const head=await active(db);
    const current=live();
    check(head && matches(current,head.w1) && !current.syncEnabled,'w1Conflict');
    const migration=await migrationCopy(db);
    const copy=await get(db,'head');
    return seal({schema:2,profileId,migration,copy,current});
  }

  async function inspect(db,box) {
    const data=await unpack(box);
    const source=await unpack(data.migration);
    const head=await verify(db,data.copy,source);
    check(matches(data.current,head.w1) && !data.current.syncEnabled,'w1Conflict');
    return data;
  }

  function replaceW1(before,after) {
    const current=live();
    check(!current.syncEnabled,'w1Conflict');
    const allowed=(a,b,c)=>check(same(a,b)||same(a,c),'w1Conflict');
    for (const k of ['data','distance','lead']) allowed(current[k],before[k],after[k]);
    for (const k of preferenceKeys) allowed(current.prefs[k],before.prefs[k],after.prefs[k]);
    const optionsKey='bikeservice_service_notice_options_v1:'+(uid??'guest');
    const options=JSON.parse(localStorage.getItem(optionsKey)??'{}');
    if (!same(current.distance,after.distance)||!same(current.lead,after.lead))
      localStorage.setItem(optionsKey,json({...options,distance:after.distance,lead:after.lead}));
    if (uid===null) {
      for (const k of preferenceKeys) {
        if (after.prefs[k]===null) localStorage.removeItem(k);
        else localStorage.setItem(k,after.prefs[k]);
      }
      writeGarage(uid,after.data);
    } else {
      const key='bikeservice_profile_v2:'+uid;
      const p=accountProfile(key);
      for (const k of preferenceKeys) {
        if (after.prefs[k]===null) delete p.prefs[k];
        else p.prefs[k]=after.prefs[k];
      }
      p.data=after.data;
      localStorage.setItem(key,json(p));
    }
    check(same(live(),after),'w1Conflict');
  }

  async function destination(db) {
    check(!await journalFor(db),'recoveryRequired');
    const head=await active(db);
    if (head) return snapshot(db);
    check(!await migrationCopy(db),'recoveryRequired');
    const current=live();
    check(!current.syncEnabled,'w1Conflict');
    return seal({schema:2,profileId,empty:true,current});
  }

  async function archiveData(db,box) {
    const data=await unpack(box);
    return data.empty===true?data:inspect(db,box);
  }

  // Auth comes exclusively from the session owner, never from backup fields.
  async function authorize() {
    guard();
    if (uid!==null) check(await verifyOwner(uid),'wrongOwner');
    guard();
  }

  async function finishSwap(db,swap,initial=false) {
    check(swap.sha256===await get(db,'swapStamp'),'damagedIntent');
    const {prior,target}=await unpack(swap);
    const archive=await get(db,'archive:'+prior);
    check(archive?.sha256===prior,'damagedCopy');
    const before=await archiveData(db,archive);
    const {migration,copy,current,empty}=await archiveData(db,target);
    check(before.copy?.sha256===await get(db,'stamp'),'revisionConflict');
    await authorize();
    if (initial && !same(live(),before.current)) {
      // No cross-store writes yet. Invalidate this stale intent.
      await batch(db,[['delete','swap'],['delete','swapStamp']]);
      throw Error('revisionConflict');
    }
    // Fail closed on quota errors and keep the hold across reloads. No
    // automatic upload even if a different tab later enables W1 sync.
    localStorage.setItem('bikeservice_recovery_hold:' + profileId,'1');
    replaceW1(before.current,current);
    const epoch=crypto.randomUUID();
    const writes=empty?['migration','migrationMirror','migrationStamp','head','lastGood','stamp'].map(k=>['delete',k]):
      [['put','migration',migration],['put','migrationMirror',migration],
       ['put','migrationStamp',migration.sha256],['put','head',copy],['put','lastGood',copy],['put','stamp',copy.sha256]];
    await batch(db,[...writes,['put','previous',prior],['put','epoch',epoch],
      ['delete','swap'],['delete','swapStamp']]);
    check(same(live(),current),'w1Conflict');
    return empty?null:view(copy.payload);
  }

  async function trusted(db,input) {
    const target=await decodeBackup(input.bytes,input.receipt,profileId,async(box,hash)=>
      box.payload.exportId===undefined ? await get(db,'issued:'+box.sha256)===true :
        await get(db,'bytes:'+hash)===box.payload.exportId);
    await authorize();
    const data=await inspect(db,target);
    validateData(data,preferenceKeys);
    return target;
  }

  async function pin(db,prior) {
    return digest([prior.sha256,await get(db,'epoch')??null]);
  }
  // Only prefix insertions are candidates. A replay must reproduce every
  // byte of the live garage, including old entries, counters and baselines.
  async function divergence(db) {
    check(!await journalFor(db),'recoveryRequired');
    const head=await active(db);
    const current=live();
    check(head && !current.syncEnabled && !matches(current,head.w1),'noConflict');
    const migration=await migrationCopy(db);
    const copy=await get(db,'head');
    const file=await seal({schema:2,profileId,migration,copy,current:head.w1});
    const pair=await seal({schema:2,profileId,current,file,epoch:await get(db,'epoch')??null});
    const changes=[],lines=[];
    let next;
    try {
      const a=JSON.parse(head.w1.data), b=JSON.parse(current.data);
      validateImport(b);
      if (a.activeBike!==b.activeBike) lines.push(['Δ',a.activeBike,'→',b.activeBike]);
      if (!same(current.distance,head.w1.distance)) lines.push(['Δ','km']);
      for (const id of new Set([...Object.keys(a.bikes),...Object.keys(b.bikes)])) {
        const old=a.bikes[id],now=b.bikes[id];
        if (same(old,now)) continue;
        const known=new Set(head.model.bikes.find(x=>x.bikeId===id)?.history.revisions.map(e=>e.id));
        const before=new Map(old?.history.map(e=>[e.id,e]));
        const after=new Map(now?.history.map(e=>[e.id,e]));
        if (old?.name!==now?.name) lines.push(['Δ',old?.name,'→',now?.name]);
        if (!same(old?.services,now?.services)) lines.push(['Δ',id,'h / km / d / m']);
        lines.push([id,old?.hours,old?.km,now?.hours,now?.km]);
        for (const k of new Set([...before.keys(),...after.keys()])) {
          const left=before.get(k),right=after.get(k);
          if (same(left,right)) continue;
          const describe=e=>{
            if (!e) return '—';
            const amount=e.amount??((e.partsCost??0)+(e.laborCost??0));
            const metric=e.kind==='ride'?e.h+' h / '+e.km+' km':
              [e.atHours!=null?e.atHours+' h':'',amount,e.currency].join(' ');
            return [e.date,e.title,metric].join(' · ');
          };
          lines.push([right?(left?'Δ':'+'):'−',k,describe(left),'→ '+describe(right)]);
        }
        if (!old||!now) continue;
        const added=now.history.slice(0,Math.max(0,now.history.length-old.history.length));
        for (const entry of added.reverse()) {
          if (before.has(entry.id)||known.has(entry.id)) continue;
          if (entry.kind==='ride') changes.push({kind:'legacyRide',bikeId:id,ride:entry});
          if (entry.kind==='cost' && typeof entry.amount==='number' &&
              ['PLN','EUR','USD','GBP','CZK','CHF'].includes(entry.currency) &&
              Object.keys(entry).every(k=>['id','kind','date','title','note','amount','currency'].includes(k)))
            changes.push({kind:'shell',bikeId:id,entries:[entry]});
        }
      }
      if (changes.length) {
        const ops=head.ops.concat(changes.map(change=>({id:crypto.randomUUID(),change})));
        const result=assemble(migration.payload,head.zone,ops,head.firstId);
        if (matches(current,result.w1)) next=await seal(result);
      }
    } catch { /* malformed, ambiguous or non-replayable W1 stays locked */ }
    check(same(live(),current),'w1Conflict');
    await batch(db,[['put','conflict:'+pair.sha256,pair],['put','issued:'+file.sha256,true]]);
    return {pair,lines,next};
  }

  return Object.freeze({
    conflict() {
      return locked(async db=>{
        const {pair,lines,next}=await divergence(db);
        return {pin:pair.sha256,lines,allowed:!!next,file:pair.payload.file,raw:pair.payload.current.data};
      });
    },
    reconcile(pin,confirmed) {
      return locked(async db=>{
        const {pair,next}=await divergence(db);
        check(confirmed===true && pair.sha256===pin && next,'w1Conflict');
        await verify(db,next);
        check(same(live(),pair.payload.current),'w1Conflict');
        // W1 is never written. An abort leaves the old head plus both backups.
        await batch(db,[['put','head',next],['put','lastGood',next],['put','stamp',next.sha256],
          ['put','resolved:'+pin,next.sha256]]);
        check(matches(live(),next.payload.w1),'w1Conflict');
      });
    },
    previewFile(file) {
      const input=structuredClone(file);
      return locked(async db=>{
        const target=await trusted(db,input);
        const data=target.payload;
        const prior=await destination(db);
        return {revision:data.copy.payload.revision,garage:JSON.parse(data.current.data),
          targetPin:await pin(db,prior),count:data.copy.payload.model.bikes.reduce(
            (n,b)=>n+b.history.revisions.length,0)};
      });
    },
    previousMount(bikeId,id) {
      return locked(async db=>{
        const head=await active(db);
        const index=priorMount(head.ops,bikeId,id);
        const slot=head.ops[index].change.mounts.find(m=>m.id===id).slotId;
        const before=assemble(await sourceFor(db),head.zone,head.ops.slice(0,index),head.firstId);
        const old=before.model.bikes.find(b=>b.bikeId===bikeId);
        const previous=old.projection.rows.findLast(r=>r.original.kind==='mount' && r.original.slotId===slot);
        const equipment=JSON.parse(before.w1.data).bikes[bikeId].equipment?.[slot];
        check(equipment,'unknownMount');
        return {slot,equipment,confirmedMountId:previous?.original.mountId??null,revision:head.revision,epoch:await get(db,'epoch')};
      });
    },

    saveLegacy(before,data,archive=false) {
      return locked(async db=>{
        check(!await journalFor(db) && !await active(db) && !await migrationCopy(db),'w1Conflict');
        if (archive && before!==null) {
          check(live().data===before,'w1Conflict');
          const backup=await seal({schema:2,profileId,w1:live()});
          await batch(db,[['put','legacy:'+backup.sha256,backup]]);
        }
        check(live().data===before,'w1Conflict');
        if (archive) localStorage.setItem('bikeservice_recovery_hold:'+profileId,'1');
        writeGarage(uid,data);
      });
    },
    exportFull(conflictPin) {
      return locked(async db=>{
        await authorize();
        let snapshotBox;
        if (conflictPin) {
          const pair=await get(db,'conflict:'+conflictPin);
          check(pair?.sha256===conflictPin,'invalidCopy');
          snapshotBox=(await unpack(pair)).file;
          await inspect(db,snapshotBox);
        } else snapshotBox=await snapshot(db);
        const exportId=crypto.randomUUID();
        const file=await seal({...snapshotBox.payload,exportId});
        validateData(file.payload,preferenceKeys);
        const output=await serializeExport(file);
        // Receipt is local and profile-specific. Never trust a receipt in a file.
        await batch(db,[['put','bytes:'+output.hash,exportId]]);
        return output;
      });
    },
    restore({file,garage,previous,confirmed,expectedRevision,epoch,targetPin}) {
      const input=structuredClone({file,garage,previous});
      return locked(async db=>{
        check(confirmed===true && Object.values(input).filter(Boolean).length===1,'confirmRestore');
        const prior=await destination(db);
        if (input.file) check(targetPin===await pin(db,prior),'revisionConflict');
        const {current,copy}=prior.payload;
        check((copy?.payload.revision??0)===expectedRevision && epoch===await get(db,'epoch'),'revisionConflict');
        let target;
        if (input.previous) {
          const pin=await get(db,'previous');
          target=await get(db,'archive:'+pin);
          check(pin && target?.sha256===pin,'damagedCopy');
        } else if (input.file) {
          target=await trusted(db,input.file);
        } else {
          // W1 has no proof of identity for old extension records.
          validateImport(input.garage);
          const w1={...current,data:json(input.garage),distance:{},lead:{}};
          const migration=await seal({schema:2,profileId,w1});
          const next=assemble(migration.payload,copy.payload.model.timeZone,[],crypto.randomUUID());
          target=await seal({schema:2,profileId,migration,copy:await seal(next),current:w1});
        }
        await archiveData(db,target);
        await authorize();
        const intent=await seal({schema:2,profileId,prior:prior.sha256,target});
        check(same(live(),current),'w1Conflict');
        guard();
        await batch(db,[['put','archive:'+prior.sha256,prior],['add','swap',intent],['add','swapStamp',intent.sha256]]);
        return finishSwap(db,intent,true);
      });
    },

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
          check(matches(head.w1,w1),'w1Conflict');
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
    withNoticeHead(expected,deliver) {
      return locked(async db=>{
        if(await journalFor(db))return;
        const head=await active(db);
        if(!head || head.revision!==expected.revision ||
           (await get(db,'epoch'))!==expected.epoch || !matches(live(),head.w1))return;
        guard();
        if(review(head,await sourceFor(db)).length || !matches(live(),head.w1))return;
        guard();
        await deliver();
      });
    },
    read() {
      return locked(async db=>{
        check(!await journalFor(db),'recoveryRequired');
        const head=await active(db);
        if (!head)return null;
        const issues=review(head,await sourceFor(db));
        check(matches(live(),head.w1),'w1Conflict');
        const result=view(head);
        if(issues.length)result.planReview=issues;
        return result;
      });
    },
    commit(request) {
      const input=structuredClone(request);
      return locked(async db=>{
        checkJSON(input);
        check(input.epoch===await get(db,'epoch'),'revisionConflict');
        const {id,expectedRevision,change}=input;
        check(input.profileId===profileId && operationId(id) && Number.isSafeInteger(expectedRevision),'operation');
        check(!await journalFor(db),'recoveryRequired');
        const head=await active(db);
        check(head && matches(live(),head.w1),'w1Conflict');
        const existing=head.ops.find(op=>op.id===id);
        if (existing) {
          check(same(existing.change,change),'operationCollision');
          return view(head);
        }
        check(id!==head.firstId && expectedRevision===head.revision,'revisionConflict');
        const source=await sourceFor(db);
        if(change.kind==='planV1'){
          check(change.catalogue===binding(change.planId,change.component,change.rule,profileId,input.epoch),'revisionConflict');
        }
        if(change.kind!=='reconcilePlansV1')check(!review(head,source).length,'planConflict');
        const next=assemble(source,head.zone,[...head.ops,{id,change}],head.firstId);
        check(!review(next,source).length,'planConflict');
        return stage(db,head.w1,next,input);
      });
    },
    interruptedImport() {
      return locked(async db=>{
        const swap=await get(db,'swap');
        if (!swap) return null;
        check(swap.sha256===await get(db,'swapStamp'),'damagedIntent');
        await unpack(swap);
        return digest([swap.sha256,live()]);
      });
    },
    cancelImport(pin,confirmed) {
      return locked(async db=>{
        const swap=await get(db,'swap');
        check(confirmed===true && swap && swap.sha256===await get(db,'swapStamp'),'confirmIntent');
        const {target,prior}=await unpack(swap);
        const archive=await get(db,'archive:'+prior);
        check(archive?.sha256===prior,'damagedCopy');
        const before=await archiveData(db,archive);
        const after=await archiveData(db,target);
        check(before.copy?.sha256===await get(db,'stamp'),'revisionConflict');
        await authorize();
        const current=live();
        check(pin===await digest([swap.sha256,current]) && same(live(),current),'revisionConflict');
        if (!same(current,before.current)) replaceW1(after.current,before.current);
        await batch(db,[['delete','swap'],['delete','swapStamp']]);
        check(same(live(),before.current),'w1Conflict');
      });
    },
    resume() {
      return locked(async db=>{
        const swap=await get(db,'swap');
        if (swap) return finishSwap(db,swap);
        const pending=await journalFor(db);
        if (pending) return finish(db,pending);
        const head=await active(db);
        if (head) check(matches(live(),head.w1),'w1Conflict');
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
        check(await digest(before)===intent.before && matches(live(),before),'w1Conflict');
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
        check(matches(live(),state.w1),'w1Conflict');
        await batch(db,[['put','head',box],['put','lastGood',box]]);
        return view(state);
      });
    }
  });
}

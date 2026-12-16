import {localStore} from './storage-local.mjs';
import {check,validateImport} from './migration-local.mjs';
import {evaluate} from './evaluate.mjs';
import {toTicks,civilDate,localDay} from './units-calendar.mjs';
import {label as t} from './editor-text.mjs';

const el=id=>document.getElementById(id);
const json=JSON.stringify;
const uid=()=>window.bsProfiles.uid;
const uuid=()=>crypto.randomUUID();
const order=id=>Number(id.split('-')[1]);
const local=['127.0.0.1','localhost','[::1]'].includes(location.hostname);

export function editor(host) {
  const regional=window.bsRegional;
  let store,head,blocked=true,busy=false,editing,session=0;
  const bike=id=>head?.model.bikes.find(b=>b.bikeId===id);
  const plan=(id,s)=>bike(id)?.plans.find(p=>p.plan.planId===s);
  const row=(id,key)=>bike(id)?.projection.rows.find(r=>r.original.id===key);
  const zone=()=>el('crZone').value.trim();
  const fail=()=>host.toast(t(blocked?'blocked':'failed'));
  const checkOffline=()=>check(local && !navigator.onLine && !window.bsProfiles.read().sync?.enabled,'offlineOnly');

  function display() {
    el('crPanel').hidden=!local;
    el('crStatus').textContent=blocked?t('blocked'):head?'W2 · '+head.revision:'W1';
    el('crZone').value=head?.model.timeZone||Intl.DateTimeFormat().resolvedOptions().timeZone;
    el('crStart').textContent=t(head?'save':'start');
    el('crExport').hidden=el('crUndo').hidden=!head;
    el('crStart').disabled=blocked;
    el('crService').hidden=el('crSave').hidden=!head;
    el('svcModalHours').required=!head;
    el('resetDataBtn').disabled=!!head||blocked;
    el('crConfirm').required=!!head;
    if (head) {
      for (const name of ['rideDate','editRideDate','extraCostDate','svcModalDate'])
        el(name).max=civilDate(localDay(Date.now(),head.model.timeZone));
    }
    document.body.dataset.storage=blocked?'blocked':head?'w2':'w1';
    document.body.dataset.revision=head?.revision??0;
  }

  async function load() {
    const current=++session;
    document.body.dataset.storage='loading';
    blocked=true;
    head=editing=null;
    store=localStore(uid(),uid);
    try {
      const result=local?await store.read():null;
      if (current!==session) return;
      if (result) {
        checkOffline();
        check(window.bsProfiles.getData()===result.garage,'w1Conflict');
        host.install(result.garage);
      }
      head=result;
      blocked=false;
    } catch { if (current===session) fail(); }
    if (current===session) {display();host.render(false);}
  }

  async function run(action) {
    if (busy) {fail();return false;}
    busy=true;
    const current=session;
    document.body.inert=true;
    try {
      await action();
      return current===session;
    } catch (error) {
      if (current===session) {
        if (/Conflict|recoveryRequired|damaged|offlineOnly|Quota|Abort|integrity/i.test(error.name+' '+error.message)) blocked=true;
        display();fail();
      }
      return false;
    } finally {busy=false;document.body.inert=false;}
  }

  function commit(change) {
    return run(async()=>{
      checkOffline();
      check(!blocked && head,'blocked');
      const current=session;
      const result=await store.commit({id:uuid(),profileId:head.profileId,expectedRevision:head.revision,
        ...(head.epoch?{epoch:head.epoch}:{}),change});
      check(current===session,'profileChanged');
      head=result;
      check(window.bsProfiles.getData()===result.garage,'w1Conflict');
      host.install(result.garage);
      display();
      host.render(false);
    });
  }

  async function restore(input) {
    const current=session;
    if (!await host.confirm(t('replace')) || current!==session) return;
    await run(async()=>{
      checkOffline();
      check(!blocked && head);
      await store.restore({...input,confirmed:true,expectedRevision:head.revision,epoch:head.epoch});
      location.reload();
    });
  }

  for (const node of document.querySelectorAll('[data-cr]')) node.textContent=t(node.dataset.cr);
  el('crStart').onclick=async()=>{
    const timeZone=zone(),current=session;
    if (!await host.confirm(t(head?'save':'start')+' · '+timeZone+'?')||current!==session) return;
    if (head) return commit({kind:'zone',timeZone,confirmed:true});
    await run(async()=>{
      checkOffline();
      check(!blocked);
      host.validate(JSON.parse(window.bsProfiles.getData()));
      store.preview(timeZone);
      await store.migrate({id:uuid(),timeZone,confirmed:true});
      await load();
    });
  };
  el('crRecover').onclick=async()=>{
    const current=session;
    if (!await host.confirm(t('recover')+'?')||current!==session) return;
    await run(async()=>{
      checkOffline();
      try {await store.resume();}
      catch (e) {
        if (!['damagedHead','integrity','projectionMismatch'].includes(e.message)) throw e;
        const db=store;
        await db.repair((await db.recovery()).copy);
      }
      location.reload();
    });
  };
  el('crUndo').onclick=()=>restore({previous:true});
  el('crExport').onclick=()=>run(async()=>{
    checkOffline();
    const file=await store.exportFull();
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([json(file)],{type:'application/json'}));
    a.download='BikeService-139.1-W2.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  });

  // Translate a B form edit into one replayable command. Discard B's
  // optimistic ride totals and service offsets in favour of C-R.1.
  function delta(raw,next,mounts) {
    const before=JSON.parse(raw);
    const bikeId=Object.keys(next.bikes).find(k=>json(before.bikes[k])!==json(next.bikes[k]));
    if (!bikeId) return {kind:'select',bikeId:next.activeBike};
    const b=next.bikes[bikeId],old=before.bikes[bikeId];
    if (!old) return {kind:'shell',bikeId,create:b};
    const byId=list=>new Map(list.map(e=>[e.id,e]));
    const a=byId(old.history),z=byId(b.history);
    const entries=b.history.filter(e=>json(a.get(e.id))!==json(e));
    const removed=old.history.filter(e=>!z.has(e.id)).map(e=>e.id);
    const ride=entries.find(e=>e.kind==='ride');
    const key=ride?.id??removed.find(id=>a.get(id).kind==='ride');
    if (key) {
      const prior=row(bikeId,key)?.original;
      const cmd={kind:'history',bikeId,expected:prior?.revision??0};
      if (!ride) return {...cmd,remove:key};
      const {id,date,title,h,km,note=''}=ride;
      return {...cmd,event:{id,date,title,note,order:prior?.order??order(id),kind:'ride',
        counters:{h:toTicks(String(h),'h'),km:toTicks(String(km),'km')}}};
    }
    check(b.hours===old.hours && b.km===old.km,'counterCorrectionNeedsReview');
    const fields={};
    for (const k of new Set([...Object.keys(old),...Object.keys(b)]))
      if (k!=='history' && json(b[k])!==json(old[k])) fields[k]=b[k]??null;
    return {kind:'shell',bikeId,fields,entries,removed,mounts};
  }

  function open(b,id,entry) {
    editing=entry;
    el('crConfirm').checked=false;
    el('crUnit').textContent=regional.get('distance');
    const e=entry && row(b.id,entry.id).original;
    const km=e?e.counters.km:b.km;
    host.writeDistance(el('crKm'),km==null?0:Number(km)/(e?1e6:1));
    if (km==null) el('crKm').value='';
    if (!e && b.hours==null) el('svcModalHours').value='';
    if (e) {
      el('svcModalDate').value=e.date;
      el('svcModalHours').value=e.counters.h==null?'':regional.inputNumber(Number(e.counters.h)/10);
      el('svcModalNote').value=entry.note??'';
      el('svcPartsCost').value=regional.inputNumber(host.amount(entry));
      host.method(entry.method??'');
    }
    el('svcModalDate').dataset.last=el('svcModalDate').value;
    // A second performed action requires its own tick, never an inferred covers relation.
    const extra=el('crExtra');
    extra.replaceChildren();
    const slot=id.match(/^cfg-(fork|shock)-(small|full)$/)?.[1];
    if (slot) {
      const other=b.services.find(s=>s.id==='cfg-'+slot+(id.endsWith('full')?'-small':'-full'));
      if (other && plan(b.id,other.id)?.plan.mountId===plan(b.id,id).plan.mountId) {
        const label=document.createElement('label');
        const input=document.createElement('input');
        input.type='checkbox';
        input.value=other.id;
        input.checked=!!e?.scopes.some(s=>s.planId===other.id);
        input.disabled=!!e;
        label.append(input,t('scope')+' · '+window.bsText(other.name));
        extra.append(label);
      }
    }
    el('crScope').textContent=t('scope')+' · '+window.bsText(b.services.find(s=>s.id===id).name);
  }

  function service(b,s,values) {
    const {date,h,km,method,note,amount}=values;
    const p=plan(b.id,s.id).plan;
    const id=editing?.id??host.id('s');
    const prior=row(b.id,id)?.original;
    const event={id,kind:'service',date,order:prior?.order??order(id),title:editing?.title??s.name,note,method,
      counters:{h:h==null?null:toTicks(String(h),'h'),km:km==null?null:toTicks(String(km),'km')},
      sources:{h:'manual',km:'manual'},scopes:[{planId:s.id,scopeId:p.scopeId,actionId:p.actionId,
        planRevision:p.revision,confirmed:el('crConfirm').checked}]};
    for (const input of el('crExtra').querySelectorAll('input:checked')) {
      const q=plan(b.id,input.value).plan;
      event.scopes.push({planId:q.planId,scopeId:q.scopeId,actionId:q.actionId,planRevision:q.revision,confirmed:true});
    }
    if (p.mountId) event.mountId=p.mountId;
    if (amount!=null && !(editing?.costRemoved && amount===0)) event.cost={amount:amount.toFixed(2),currency:editing?regional.entryCurrency(editing):regional.get('currency')};
    return commit({kind:'history',bikeId:b.id,expected:prior?.revision??0,event});
  }

  return {
    load,fail,commit,open,service,restore,validateImport,
    saveLegacy(before,data,archive) {
      if (!local) return window.bsProfiles.saveData(data);
      return store.saveLegacy(before,data,archive);
    },
    get active(){return !!head;},get blocked(){return blocked;},
    get currency(){return editing && regional.entryCurrency(editing);},
    today(){return civilDate(localDay(Date.now(),head.model.timeZone));},
    async save(raw,next,mounts) {
      try {return await commit(delta(raw,JSON.parse(json(next)),mounts));}
      catch {fail();return false;}
    },
    assessment(id,s,now) {
      const item=plan(id,s);
      if (!item) return;
      const reading=bike(id).projection.reading;
      return {adapted:{...item,reading},result:evaluate(item.plan,item.anchors,reading,now)};
    },
    entries(b) {
      if (!head) return b.history;
      const entries=new Map(b.history.map(e=>[e.id,e]));
      for (const {original:e} of bike(b.id).projection.rows) {
        if (e.kind!=='service'||entries.has(e.id)) continue;
        entries.set(e.id,{...e,serviceId:e.scopes[0].planId,partsCost:Number(e.cost?.amount??0),
          currency:e.cost?.currency,costRemoved:!e.cost});
      }
      return [...entries.values()];
    },
    details(b,id) {
      const r=row(b.id,id);
      if (!r) return '';
      const format=c=>[c.h==null?'— h':window.bsI18n.unit(Number(c.h)/10,'hour',1),
        c.km==null?'— '+regional.get('distance'):regional.distance(Number(c.km)/1e6,2)].join(' · ');
      const source=format(r.original.counters),adjusted=format(r.projected);
      return t('original')+' '+source+(source===adjusted?'':' · '+t('projected')+' '+adjusted);
    },
    async entry(b,item,remove,costOnly) {
      const prior=row(b.id,item.id)?.original;
      const s=b.services.find(s=>s.id===item.serviceId);
      if (!prior||!s) return fail();
      if (!remove) return host.open(s.id,item);
      if (!await host.confirm(costOnly?'Usunąć koszt? Zdarzenie serwisowe pozostanie w historii.':'Usunąć cały wpis i jego koszt?','delete')) return;
      if (!costOnly) return commit({kind:'history',bikeId:b.id,remove:item.id,expected:prior.revision});
      // Cost-only edits preserve the exact event (including original fixed offsets).
      return commit({kind:'removeCost',bikeId:b.id,id:item.id,expected:prior.revision});
    }
  };
}

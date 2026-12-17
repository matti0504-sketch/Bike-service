import {proposal,ruleOf} from './plan-change.mjs';
import {noticeSnapshot} from './notification-policy.mjs';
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

  const describe=r=>[r.hours && r.hours+' h',r.days && r.days+' d',r.months && r.months+' mo'].filter(Boolean).join(' / ');
  function reviewPanel(result,current) {
    const panel=el('crConflict'),issues=result.planReview;
    const known=issues.every(i=>i.restore);
    const summary=[t('planReview'),...issues.map(i=>i.bikeId+' · '+i.planId+' · '+describe(i.from)+
      ' → '+(i.restore?describe(i.restore):'?'))].join('\n');
    panel.textContent=summary+'\n'+(known?'':t('review'));
    panel.style.whiteSpace='pre-line';
    panel.hidden=false;
    if(!known)return;
    const button=document.createElement('button');
    button.type='button';
    button.id='crPlanRepair';
    button.textContent=t('planRepair');
    button.onclick=async()=>{
      if(!await host.confirm(summary+'\n'+t('planRepair')+'?') || session!==current)return;
      await run(async()=>{
        checkOffline();
        await store.commit({profileId:result.profileId,id:uuid(),...(result.epoch?{epoch:result.epoch}:{}),expectedRevision:result.revision,
          change:{kind:'reconcilePlansV1',revision:result.revision,issues,confirmed:true}});
        await load();
      });
    };
    panel.append(button);
  }

  async function load() {
    const current=++session;
    delete document.body.dataset.noticeRevision;
    delete document.body.dataset.noticeDue;
    document.body.dataset.storage='loading';
    blocked=true;
    head=editing=null;
    el('crConflict').hidden=true;
    el('crConflict').replaceChildren();
    el('adrReceipt').value=el('adrInput').value=el('adrFile').value='';
    el('adrOutput').hidden=el('adrCancel').hidden=true;
    el('adrMessage').textContent='';
    store=localStore(uid(),()=>current===session?uid():undefined,id=>window.bsRecoveryOwner(id));
    try {
      const result=local?await store.read():null;
      if (current!==session) return;
      if (result) {
        checkOffline();
        check(window.bsProfiles.getData()===result.garage,'w1Conflict');
        host.install(result.garage);
      }
      head=result;
      blocked=!!head?.planReview;
      if(blocked)reviewPanel(head,current);
    } catch (error) {
      if (current!==session) return;
      if (error.message==='recoveryRequired') {
        try {
          const pin=await store.interruptedImport();
          if (pin && current===session) {
            feedback('interrupted');
            el('adrCancel').hidden=false;
            el('adrCancel').onclick=async()=>{
              if (!await host.confirm(t('stopImport')+'?') || current!==session) return;
              await run(async()=>{
                checkOffline();
                await store.cancelImport(pin,true);
                location.reload();
              });
            };
          } else if (current===session) fail();
        } catch { if (current===session) fail(); }
      } else if (error.message==='w1Conflict') {
        try {
          checkOffline();
          const data=await store.conflict();
          if (current===session) showConflict(data,current);
        } catch { if (current===session) fail(); }
      } else fail();
    }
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
        display();
        if (['revisionConflict','profileChanged'].includes(error.message)) feedback('stale');
        else if (error.message==='catalogueUnavailable') host.toast(t('catalogueUnavailable'));
        else if (error.message==='wrongOwner') feedback('owner');
        else if (error.message==='w1Conflict') await load();
        else if (['unknownMount','inactiveMount','dependentService'].includes(error.message)) host.toast(t('dependency'));
        else if (['unlinkedBaselineNeedsReview','missingW1Fallback','wouldLoseW1Entry','scopeCorrectionNeedsReview'].includes(error.message)) host.toast(t('anchor'));
        else fail();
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

  function download(name,raw) {
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
    a.download='BikeService-'+name+'.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }

  function showConflict(data,current) {
    const panel=el('crConflict');
    const lines=data.lines.map(row=>row.length===5 ?
      row[0]+' · '+row[1]+' h / '+row[2]+' km → '+row[3]+' h / '+row[4]+' km' : row.join(' · '));
    const summary=[t('conflict'),...lines].join('\n');
    const info=document.createElement('p');
    info.textContent=summary+(data.allowed?'':'\n'+t('review'));
    info.style.whiteSpace='pre-line';
    panel.replaceChildren(info);
    panel.hidden=false;
    function button(id,text,action) {
      const node=document.createElement('button');
      node.type='button';
      node.id=id;
      node.textContent=text;
      node.onclick=async()=>{
        if (session!==current) return;
        try {checkOffline();await action();} catch {fail();}
      };
      panel.append(node);
    }
    button('crW1',t('download')+' W1',()=>download('W1',data.raw));
    button('crW2',t('download')+' W2',()=>exportBackup(data.pin));
    if (data.allowed) button('crAccept',t('accept'),async()=>{
      if (!await host.confirm(t('accept')+'?\n'+summary) || session!==current) return;
      await run(async()=>{
        checkOffline();
        await store.reconcile(data.pin,true);
        await load();
      });
    });
    host.toast(t('conflict'));
  }

  async function undoMount(b,item) {
    const current=session;
    const event=row(b.id,item.id)?.original;
    try {
      check(event?.kind==='mount');
      const prev=await store.previousMount(b.id,item.id);
      check(current===session && prev.revision===head.revision && prev.epoch===head.epoch);
      const eq=prev.equipment;
      const description=[b.name,prev.slot,eq.type,eq.model,eq.serial,prev.confirmedMountId??'W1'].filter(Boolean).join(' · ');
      if (!await host.confirm(t('mount')+' '+description) || current!==session) return;
      await commit({kind:'undoMount',bikeId:b.id,id:item.id,expected:event.revision,
        confirmedMountId:prev.confirmedMountId,confirmed:true});
    } catch { if (current===session) host.toast(t('dependency')); }
  }

  function feedback(key) {
    el('adrMessage').textContent=t(key);
    host.toast(t(key));
  }

  el('adrCopy').onclick=async()=>{
    try {
      await navigator.clipboard.writeText(el('adrReceipt').value);
      feedback('copied');
    } catch {el('adrReceipt').select();}
  };
  el('adrSave').onclick=()=>{
    const receipt=el('adrReceipt').value;
    if (!receipt) return;
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([receipt],{type:'text/plain'}));
    link.download='BS-W2-'+receipt.split(':')[2]+'.txt';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  el('adrVerify').onclick=()=>{
    if (!el('adrInput').value.trim()) return feedback('missing');
    el('adrFile').click();
  };
  el('adrFile').onchange=async e=>{
    const current=session;
    const file=e.target.files[0];
    e.target.value='';
    if (!file) return;
    const receipt=el('adrInput').value.trim();
    if (!receipt) return feedback('missing');
    if (file.size>64*1024*1024) return feedback('failed');
    try {
      const bytes=new Uint8Array(await file.arrayBuffer());
      if (current!==session) return feedback('stale');
      await restore({file:{bytes,receipt}});
    } catch {feedback('failed');}
  };

  async function restore(input) {
    const current=session;
    let summary='',targetPin;
    el('adrMessage').textContent='';
    try {
      checkOffline();
      const preview=input.file?await store.previewFile(input.file):{garage:input.garage};
      if (current!==session) return;
      targetPin=preview.targetPin;
      if (preview.garage) {
        host.validate(preview.garage);
        const bikes=Object.values(preview.garage.bikes);
        summary=[t('summary'),window.bsProfiles.uid??t('guest'),preview.revision?'W2 · '+preview.revision:'W1',
          ...bikes.map(b=>b.name+' · '+b.hours+' h / '+b.km+' km · '+b.history.length+' × '+window.bsText('Historia'))].join('\n');
      }
    } catch (e) {
      const reasons={noReceipt:input.file?.receipt===undefined?'receipt':'missing',wrongOwner:'owner',
        badHash:'badHash',badId:'badId',unknownSchema:'schema',profileChanged:'stale',w1Conflict:'stale'};
      if (current===session) feedback(reasons[e.message]??'failed');
      return;
    }
    const agreed=await host.confirm(summary+'\n'+t('hold')+'\n'+t('replace'));
    if (current!==session) return feedback('stale');
    if (!agreed) return;
    await run(async()=>{
      checkOffline();
      check(!blocked && (head||input.file));
      await store.restore({...input,targetPin,confirmed:true,expectedRevision:head?.revision??0,epoch:head?.epoch});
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
  const exportBackup=pin=>run(async()=>{
    checkOffline();
    const current=session;
    const {bytes,receipt}=await store.exportFull(pin);
    check(current===session,'profileChanged');
    el('adrReceipt').value=receipt;
    el('adrOutput').hidden=false;
    el('adrMessage').textContent=t('instructions');
    download('139.1-W2-'+receipt.split(':')[2],bytes);
  });

  el('crExport').onclick=()=>exportBackup();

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
    load,fail,commit,open,service,restore,validateImport,undoMount,
    get noticeGeneration(){return head?(head.epoch??'initial'):null;},
    get planConflict(){return !!head?.planReview;},
    offer(b,template,input,live,close){
      if(blocked || !b || input.dataset.custom==='1')return;
      const id='cfg-'+template.k;
      const s=b.services.find(x=>x.id===id);
      if(!s || s.customInterval!=null || s.source==='Własny' || !(s.hours || s.days))return;
      const from=ruleOf(s),rule=ruleOf(template);
      if(json(from)===json(rule))return;
      const hint=input.parentNode.nextElementSibling;
      input.value=from.hours??from.days;
      el('unit-'+template.k).value=from.hours!=null?'h':'days';
      const text=t('planKeep')+': '+describe(from)+' · '+t('planOffer')+': '+describe(rule);
      hint.textContent=text+' · '+hint.textContent;
      const p=plan(b.id,id)?.plan;
      if(!head || !p){hint.append(' · W2');return;}
      const offer=proposal(b,p,template,head.revision,head.profileId,head.epoch);
      if(!offer)return;
      const saved=head,owner=session;
      const current=()=>input.isConnected && saved===head && owner===session && !blocked &&
        input.dataset.custom==='0' && live(offer.component,ruleOf);
      if(!current()){hint.append(' · '+t('planReopen'));return;}
      const button=document.createElement('button');
      button.type='button';
      button.className='btn';
      button.dataset.acceptPlan=id;
      button.style.whiteSpace='normal';
      button.textContent=t('planAccept');
      button.onclick=async()=>{
        if(!current())return fail();
        if(!await host.confirm(window.bsText(template.name)+'\n'+text+'\n'+t('planAccept')+'?'))return;
        if(!current())return fail();
        if(await commit({...offer,confirmed:true}))close();
      };
      hint.after(button);
    },
    saveLegacy(before,data,archive) {
      if (!local) return window.bsProfiles.saveData(data);
      return store.saveLegacy(before,data,archive);
    },
    notices(identity,prefs,lead,phases,monitored,send) {
      const current=head,owner=session;
      return store.withNoticeHead(current,async()=>{
        if(current!==head || owner!==session || blocked)return;
        checkOffline();
        await send(noticeSnapshot(head,identity,prefs,lead,phases,Date.now(),monitored));
      });
    },
    get session(){return session;},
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

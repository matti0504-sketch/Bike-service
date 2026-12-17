/** C-R.2. Deterministic reconstruction from an unchanged W1 seed and local commands. */
import {acceptPlan,reconcilePlans} from './plan-change.mjs';
import {adaptLegacyService} from './legacy-138.mjs';
import {startHistory, recordEvent, removeEvent, projectHistory} from './history-projection.mjs';
import {dayIndex, isTimeZone, toTicks, readTicks, isCustomInterval} from './units-calendar.mjs';
import {evaluate} from './evaluate.mjs';

export function check(value, code = 'invalidData') {
  if (!value) throw new Error(code);
}
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const forbidden = new Set(['constructor','prototype','__proto__']);
const validId = s => typeof s === 'string' && /^[A-Za-z0-9._-]{1,160}$/.test(s) && !forbidden.has(s);
const fits = value => new TextEncoder().encode(JSON.stringify(value)).length <= 60000;
const tick = (n,u) => n == null ? null : toTicks(String(n),u);
const pair = (h,km) => ({h:tick(h,'h'),km:tick(km,'km')});
const key = (bike,plan) => JSON.stringify([bike,plan]);


export function checkJSON(value, depth = 0) {
  check(depth < 64, 'depth');
  if (typeof value === 'number') check(Number.isFinite(value));
  else if (value !== null && typeof value === 'object') {
    check(Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype);
    for (const [k,v] of Object.entries(value)) {
      if (k==='autoApply') check(v===false,'unsafeField');
      check(!forbidden.has(k) && !/^(?:accessToken|refreshToken|token|password|privateKey|apiKey|subscription|vapid|auth|endpoint|verified|approved|trusted|isPro)$/i.test(k), 'unsafeField');
      checkJSON(v,depth+1);
    }
  } else check(value === null || ['string','boolean'].includes(typeof value));
}

function keys(row, allowed) {
  check(object(row) && Object.keys(row).every(k=>allowed.includes(k)), 'invalidFields');
}
function unique(list) {
  check(Array.isArray(list));
  const ids = new Set();
  for (const row of list) {
    check(object(row) && typeof row.id === 'string' && row.id.trim() && !ids.has(row.id), 'duplicateOrMissingId');
    ids.add(row.id);
  }
}
function number(n) {
  check(typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1e12, 'invalidNumber');
}
function validateGarage(raw) {
  check(typeof raw === 'string','missingGarage');
  const g = JSON.parse(raw);
  checkJSON(g);
  check(object(g.bikes) && (g.activeBike == null || Object.hasOwn(g.bikes,g.activeBike)), 'invalidGarage');
  for (const [id,b] of Object.entries(g.bikes)) {
    check(id && id === b.id && typeof b.name === 'string' && b.name.trim(), 'invalidBike');
    unique(b.services);
    unique(b.history);
    for (const n of [b.hours,b.km]) if (n != null) number(n);
    for (const e of b.history) {
      check(['ride','service','cost','replacement'].includes(e.kind) && dayIndex(e.date) !== null,'invalidEntry');
      for (const k of ['h','km','amount','atHours','partsCost','laborCost']) if (e[k] != null) number(e[k]);
      if (e.currency != null) check(/^[A-Z]{3}$/.test(e.currency),'invalidCurrency');
    }
  }
  return g;
}

function legacyBike(profileId,b,timeZone,options,issues) {
  const owner = {profileId,bikeId:b.id};
  const issue = (item,reason) => issues.push({bikeId:b.id,item,reason});
  const rides = [];
  for (const e of b.history) {
    if (!validId(e.id)) issue(e.id,'localIdOnly');
    if (e.kind === 'ride') rides.push({...owner,id:e.id,kind:'ride',legacy:true,date:e.date,counters:pair(e.h,e.km)});
  }
  let history = startHistory({...owner,counters:pair(b.hours,b.km),sources:{h:'W1',km:'W1'},rides});
  for (const unit of ['h','km']) {
    if (b[unit==='h'?'hours':'km']==null || history.fixed[unit]===null) issue(b.id,'incomplete:'+unit);
  }
  const plans = b.services.map(s=>{
    if (!validId(s.id)) issue(s.id,'localIdOnly');
    const distance = options[key(b.id,s.id)];
    const adapted = adaptLegacyService(b,s,{timeZone,distance});
    for (const reason of adapted.issues) issue(s.id,reason);
    const {plan,anchors,legacy} = adapted;
    // A legacy ID names a W1 action, never an inferred component or manufacturer claim.
    Object.assign(plan,{profileId,actionId:s.id,scopeId:s.id});
    const reference = b.history.find(e=>e.id===s.lastEventId);
    if (!reference || reference.kind !== 'service' || reference.serviceId !== s.id ||
        reference.date !== s.lastDate || tick(reference.atHours,'h') !== anchors['service-baseline'].counters.h) {
      issue(s.id,'unlinkedBaseline');
    }
    if (distance && anchors['distance-start']) {
      anchors['distance-start'].kind='observation';
      anchors['distance-start'].settingId=distance.id ?? null;
    }
    const item={plan,anchors,legacy,issues:adapted.issues,sourceClass:plan.override?.kind==='replace'?'user':'legacy-estimate'};
    if (anchors['distance-start']) {
      item.observation={cycle:plan.cycleAnchorId,anchor:structuredClone(anchors['distance-start'])};
    }
    return item;
  });
  for (const e of b.history) {
    if (e.kind !== 'service') continue;
    const service = b.services.find(s=>s.id===e.serviceId);
    if (!service) { issue(e.id,'unlinkedService'); continue; }
    const scope = {planId:service.id,actionId:service.id,scopeId:service.id,confirmed:true};
    history = recordEvent(history,{...owner,id:e.id,kind:'service',legacy:true,date:e.date,
      counters:pair(e.atHours,null),sources:{h:'W1'},scopes:[scope]});
    issue(e.id,'missingHistoricalKm');
  }
  return {bikeId:b.id,history,plans};
}

function fromTicks(value,unit) {
  if (value == null) return null;
  const n = Number(value)/(unit==='h'?10:1e6);
  check(tick(n,unit)===value,'lossyW1');
  return n;
}

function validateEvent(e, bike) {
  keys(e,['id','date','order','kind','counters','sources','scopes','mountId','slotId','confirmed','note','title','method','cost']);
  check(validId(e.id) && Number.isSafeInteger(e.order) && dayIndex(e.date)!==null,'eventKey');
  for (const [field,max] of [['note',12000],['title',400],['method',100]]) {
    if (e[field]!=null) check(typeof e[field]==='string' && e[field].length<=max,'eventText');
  }
  if (e.sources) {
    keys(e.sources,['h','km']);
    for (const value of Object.values(e.sources)) check(typeof value==='string' && value.length<=100);
  }
  if (e.cost) {
    keys(e.cost,['amount','currency']);
    check(/^[A-Z]{3}$/.test(e.cost.currency));
    number(Number(e.cost.amount));
  }
  if (e.kind==='ride') {
    check(e.counters.h!=null && e.counters.km!=null && !e.cost && !e.mountId && !e.scopes);
  } else if (e.kind==='mount') {
    check(validId(e.slotId) && validId(e.mountId) && !e.scopes);
  } else {
    check(e.kind==='service' && Array.isArray(e.scopes));
    for (const s of e.scopes) {
      keys(s,['planId','actionId','scopeId','confirmed','planRevision','evidenceRef']);
      const plan = bike.plans.find(x=>x.plan.planId===s.planId)?.plan;
      if (plan?.mountId) {
        const current=projectHistory(bike.history).rows.findLast(r=>r.original.kind==='mount' &&
          r.original.slotId===plan.slotId)?.original;
        check(current?.mountId===plan.mountId && (e.date>current.date ||
          (e.date===current.date && (e.order>current.order ||
          (e.order===current.order && e.id>current.id)))),'inactiveMount');
      }
      check(plan && plan.actionId===s.actionId && plan.scopeId===s.scopeId &&
        plan.mountId===e.mountId && s.planRevision===plan.revision && s.evidenceRef==null,'scopeMismatch');
    }
  }
}

function updateHistory(bike,b,cmd,rev) {
  const {profileId,bikeId} = bike.history;
  const event = cmd.event;
  const id = event?.id ?? cmd.remove;
  const prior = bike.history.revisions.findLast(e=>e.id===id);
  const old = b.history.find(e=>e.id===id);
  if (event && prior?.kind==='service') {
    check(JSON.stringify(event.scopes.map(s=>s.planId))===JSON.stringify(prior.scopes.map(s=>s.planId)),
      'scopeCorrectionNeedsReview');
    check(!old || event.counters.h!=null,'wouldLoseW1Entry');
  }
  check(!old || prior,'occupiedId');
  if (event) {
    validateEvent(event,bike);
    if (prior?.legacy && prior.order==null && event.order===Number(id.split('-')[1])) {
      event.legacy=true;
      delete event.order;
    }
    bike.history = recordEvent(bike.history,{...event,profileId,bikeId},cmd.expected);
  } else {
    check(validId(id) && prior,'unknownEvent');
    bike.history = removeEvent(bike.history,{profileId,bikeId,id},cmd.expected,cmd.confirmedMountId);
  }
  const projection = projectHistory(bike.history);
  const ride = (event ?? prior).kind==='ride';
  if (ride) {
    for (const unit of ['h','km']) {
      const current = fromTicks(projection.reading.counters[unit],unit);
      if (current==null) check(b[unit==='h'?'hours':'km']==null,'unknownCurrent');
      else b[unit==='h'?'hours':'km']=current;
    }
  }
  if (old) b.history.splice(b.history.indexOf(old),1);
  // W1 has no representation for W2-only mounts, plans, or missing hours.
  if (event && ride) {
    b.history.unshift({...old,id,kind:'ride',date:event.date,title:event.title ?? old?.title ?? '',
      note:event.note ?? old?.note ?? '',h:fromTicks(event.counters.h,'h'),km:fromTicks(event.counters.km,'km')});
  } else if (event?.kind==='service' && event.counters.h!=null &&
             b.services.some(s=>s.id===event.scopes[0].planId)) {
    const serviceId=event.scopes[0].planId;
    const entry={id,kind:'service',serviceId,date:event.date,atHours:fromTicks(event.counters.h,'h'),
      title:event.title ?? b.services.find(s=>s.id===serviceId).name, note:event.note ?? ''};
    if (old?.component) entry.component=old.component;
    if (!event.cost) entry.costRemoved=true;
    if (event.method) entry.method=event.method;
    if (event.cost) {
      check(/^\d+(?:\.\d{1,2})?$/.test(event.cost.amount),'costPrecision');
      entry.currency=event.cost.currency;
      entry.partsCost=event.method==='W serwisie'?0:Number(event.cost.amount);
      entry.laborCost=event.method==='W serwisie'?Number(event.cost.amount):0;
    }
    b.history.unshift(entry);
  }
  const entries = new Map(b.history.map(row=>[row.id,row]));
  for (const {original:e,projected} of projection.rows) {
    if (e.kind==='service' && entries.has(e.id) && projected.h!==null)
      entries.get(e.id).atHours=fromTicks(projected.h,'h');
  }
  for (const item of bike.plans) {
    const {plan,anchors} = item;
    if (plan.mountId && !b.services.some(s=>s.id===plan.planId)) continue;
    const matches = e=>e?.mountId===plan.mountId && e?.scopes?.some(s=>s.planId===plan.planId);
    const affected = matches(prior) || matches(event);
    if (!affected && !ride) continue;
    const base=anchors['service-baseline'];
    const last=projection.rows.findLast(r=>matches(r.original));
    const s=b.services.find(s=>s.id===plan.planId);
    // Never guess that an orphaned W1 baseline belongs to a different service.
    if (!plan.mountId && s && !item.linked && base?.date && (!affected || !event || (event.date < base.date || (event.date===base.date && !!prior)))) {
      if (ride && base.counters.h!=null && (event?.date<=base.date || prior?.date<=base.date))
        throw Error('unlinkedBaselineNeedsReview');
      continue;
    }
    if (item.originalBaseline && (!last || (!plan.mountId && (last.original.date<item.originalBaseline.date || (last.original.date===item.originalBaseline.date && last.original.legacy))))) {
      // No trustworthy link between this plan's original W1 anchor and an older row.
      if (!plan.mountId && ride && (event?.date<=item.originalBaseline.date || prior?.date<=item.originalBaseline.date))
        throw Error('unlinkedBaselineNeedsReview');
      if (plan.mountId) {
        const mount=projection.rows.find(r=>r.original.id===plan.mountId);
        item.originalBaseline.counters=mount.projected;
      }
      anchors['service-baseline']=structuredClone(item.originalBaseline);
      plan.cycleAnchorId=item.originalBaseline.eventId ?? item.originalBaseline.date;
      if (s) {
        s.lastHours=fromTicks(item.originalBaseline.counters.h,'h');
        s.lastDate=item.originalBaseline.date;
        if (item.originalBaseline.eventId) s.lastEventId=item.originalBaseline.eventId;
        else delete s.lastEventId;
      }
      item.linked=false;
      if (item.observation?.cycle===plan.cycleAnchorId) {
        anchors['distance-start']=structuredClone(item.observation.anchor);
        item.distanceFromService=false;
      } else if (plan.mountId) {
        anchors['distance-start']={id:'distance-start',eventId:plan.mountId,counters:{km:item.originalBaseline.counters.km}};
      } else delete anchors['distance-start'];
    } else if (!last) {
      if (!affected) continue;
      plan.cycleAnchorId=null;
      delete anchors['service-baseline'];
      delete anchors['distance-start'];
      if (s && s.lastEventId===id) throw Error('missingW1Fallback');
    } else {
      const {original:e,projected} = last;
      if (!affected && base?.eventId!==e.id) continue;
      const changed = base?.eventId!==e.id;
      anchors['service-baseline']={id:'service-baseline',eventId:e.id,date:e.date,counters:projected};
      plan.cycleAnchorId=e.id;
      item.linked=true;
      if (item.observation?.cycle===e.id) {
        anchors['distance-start']=structuredClone(item.observation.anchor);
        item.distanceFromService=false;
      } else if (changed || item.distanceFromService) {
        anchors['distance-start']={id:'distance-start',eventId:e.id,counters:{km:projected.km}};
        item.distanceFromService=true;
      }
      if (s && entries.has(e.id) && projected.h!=null) {
        s.lastHours=fromTicks(projected.h,'h'); s.lastDate=e.date; s.lastEventId=e.id;
      }
    }
    plan.revision=rev;
  }
}

/** Restrict all identifiers interpolated in older W1 templates, including
 * history buttons. Only raster data URLs are accepted as bike photos. */
export function validateImport(g) {
  checkJSON(g);
  validateGarage(JSON.stringify(g));
  keys(g,['activeBike','bikes']);
  for (const b of Object.values(g.bikes)) {
    check([b,...b.services,...b.history].every(x=>validId(x.id)),'unsafeId');
    check(!b.photo || (typeof b.photo==='string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(b.photo)),'unsafePhoto');
    for (const e of b.history) {
      check(!e.serviceId||validId(e.serviceId),'unsafeId');
      check(typeof e.title==='string' && e.title.length<=400 && (e.note==null ||
        (typeof e.note==='string' && e.note.length<=12000)),'invalidEntry');
    }
    for (const s of b.services) {
      check(!s.lastEventId||validId(s.lastEventId),'unsafeId');
      check(typeof s.name==='string' && s.name.length<=400 && dayIndex(s.lastDate)!==null,'invalidService');
      for (const k of ['lastHours','hours','days','calendarMonths','customInterval']) if (s[k]!=null) number(s[k]);
    }
  }
}

// Only shell-owned metadata and separate expenses travel through this path.
// History, service corrections and rides use updateHistory exclusively.
function shell(model,g,cmd,revision) {
  const {bikeId,fields={},entries=[],mounts=[],removed=[]}=cmd;
  check(validId(bikeId),'unknownBike');
  const b=g.bikes[bikeId];
  if (!b) {
    check(cmd.create?.id===bikeId && !cmd.create.history.length,'newBike');
    g.bikes[bikeId]=cmd.create;
    g.activeBike=bikeId;
    const added=legacyBike(model.profileId,cmd.create,model.timeZone,{},model.issues);
    for (const item of added.plans) {
      item.plan.revision=revision;
      item.originalBaseline=structuredClone(item.anchors['service-baseline']);
    }
    model.bikes.push(added);
    return;
  }
  const bike=model.bikes.find(x=>x.bikeId===bikeId);
  keys(fields,['name','type','electric','photo','art','equipment','hiddenServiceIds','services']);
  const old=b.services;
  Object.assign(b,fields);
  for (const id of removed) {
    check(b.history.some(e=>e.id===id && e.kind==='cost'),'protectedEntry');
    b.history=b.history.filter(e=>e.id!==id);
  }
  for (const e of entries) {
    const index=b.history.findIndex(x=>x.id===e.id);
    check(['cost','replacement'].includes(e.kind) && (index<0 || b.history[index].kind===e.kind),'protectedEntry');
    if (index>=0) b.history[index]=e;
    else b.history.unshift(e);
  }
  if (fields.services) {
    for (const s of b.services) {
      const previous=old.find(x=>x.id===s.id);
      let item=bike.plans.find(x=>x.plan.planId===s.id);
      if (!item) {
        const added=legacyBike(model.profileId,{...b,services:[s],history:[]},model.timeZone,{},model.issues);
        item=added.plans[0];
        item.originalBaseline=structuredClone(item.anchors['service-baseline']);
        item.plan.revision=revision;
        bike.plans.push(item);
      } else if (previous && (previous.customInterval!==s.customInterval || previous.customUnit!==s.customUnit)
                 && (previous.customInterval || s.customInterval)) {
        const adapted=adaptLegacyService(b,s,{timeZone:model.timeZone});
        const km=item.plan.override?.conditions.find(c=>c.unit==='km');
        item.plan.conditions=adapted.plan.conditions;
        item.plan.override=adapted.plan.override;
        if (km) (item.plan.override??={kind:'add',conditions:[]}).conditions.push(km);
        item.plan.revision=revision;
      }
    }
  }
  for (const {id,slotId} of mounts) {
    const row=entries.find(x=>x.id===id && x.kind==='replacement');
    check(row && validId(slotId),'mount');
    const event={id,slotId,mountId:id,kind:'mount',date:row.date,confirmed:true,
      counters:pair(row.atHours,b.km),sources:{h:'manual',km:'manual'},order:Number(id.split('-')[1])};
    validateEvent(event,bike);
    bike.history=recordEvent(bike.history,{...event,bikeId,profileId:model.profileId});
    for (const s of b.services.filter(s=>s.lastEventId===id)) {
      check(s.id.replace(/^cfg-/,'').split('-')[0]===slotId,'scopeMismatch');
      const item=bike.plans.find(x=>x.plan.planId===s.id);
      item.originalBaseline={id:'service-baseline',eventId:id,date:row.date,counters:event.counters};
      item.anchors={'service-baseline':structuredClone(item.originalBaseline),
        'distance-start':{id:'distance-start',eventId:id,counters:{km:event.counters.km}}};
      item.linked=false;
      item.distanceFromService=true;
      delete item.observation;
      Object.assign(item.plan,{revision,cycleAnchorId:id,slotId,mountId:id});
    }
  }
}

function apply(model,g,op,revision) {
  const cmd=structuredClone(op.change);
  if (cmd.kind==='shell') return shell(model,g,cmd,revision);
  if (cmd.kind==='select') {
    check(Object.hasOwn(g.bikes,cmd.bikeId),'unknownBike');
    g.activeBike=cmd.bikeId;
    return;
  }
  check(fits(op),'recordLimit');
  if (cmd.kind==='zone') {
    keys(cmd,['kind','timeZone','confirmed']);
    check(cmd.confirmed===true && isTimeZone(cmd.timeZone),'confirmZone');
    model.timeZone=cmd.timeZone;
    for (const bike of model.bikes) for (const {plan} of bike.plans) plan.timeZone=cmd.timeZone;
    return;
  }
  const bike=model.bikes.find(x=>x.bikeId===cmd.bikeId);
  check(bike && validId(cmd.bikeId),'unknownBike');
  const b=g.bikes[cmd.bikeId];
  if (cmd.kind==='legacyRide') {
    const {id,date,h,km,title,note}=cmd.ride;
    check(!b.history.some(e=>e.id===id) && /^r-\d+-/.test(id) && h>0 && km>0,'unsafeRide');
    const event={id,date,title,note,kind:'ride',order:Number(id.split('-')[1]),counters:pair(h,km)};
    updateHistory(bike,b,{expected:0,event},revision);
    // Keep 138.0's field order, but accept only lossless replay.
    check(JSON.stringify(cmd.ride)===JSON.stringify({id,kind:'ride',date,h,km,title,note}) &&
      b.history[0].h===h && b.history[0].km===km,'unsafeRide');
    b.history[0]=cmd.ride;
    return;
  }
  if (cmd.kind==='removeCost') {
    const prior=bike.history.revisions.findLast(e=>e.id===cmd.id);
    check(prior?.kind==='service' && !prior.deleted,'unknownService');
    const event=structuredClone(prior);
    delete event.cost;
    bike.history=recordEvent(bike.history,event,cmd.expected);
    const entry=b.history.find(e=>e.id===cmd.id);
    if (entry) Object.assign(entry,{partsCost:0,laborCost:0,costRemoved:true});
    return;
  }
  if (cmd.kind==='history') {
    keys(cmd,['kind','bikeId','event','remove','expected','confirmedMountId']);
    check(Number.isSafeInteger(cmd.expected) && cmd.expected>=0 && Boolean(cmd.event)!==Boolean(cmd.remove));
    updateHistory(bike,b,cmd,revision);
    if (cmd.remove) check(!b.services.some(s=>s.lastEventId===cmd.remove),'missingW1Fallback');
    return;
  }
  const item=bike.plans.find(x=>x.plan.planId===cmd.planId);
  check(validId(cmd.planId),'planId');
  if (cmd.kind==='rules') {
    const {conditions,mode,observe}=cmd;
    check(item && cmd.confirmed && conditions.length && conditions.length<=4,'rules');
    const {plan,anchors}=item;
    if (observe) {
      const km=projectHistory(bike.history).reading.counters.km;
      check(km!=null,'missingKm');
      anchors['distance-start']={id:'distance-start',kind:'observation',settingId:op.id,counters:{km}};
      item.observation={cycle:plan.cycleAnchorId,anchor:structuredClone(anchors['distance-start'])};
      item.distanceFromService=false;
    }
    const next=conditions.map(c=>{
      check(c.origin!=='user'||isCustomInterval(readTicks(c.interval,c.unit),c.unit),'interval');
      return {...c,anchorId:c.unit==='km'?'distance-start':'service-baseline'};
    });
    plan.override={kind:'replace',conditions:next,mode};
    plan.revision=revision;
    item.sourceClass='user';
    check(evaluate(plan,anchors,null,0).valid,'invalidPlan');
    const primary=next.find(c=>c.origin==='user' && ['h','d'].includes(c.unit));
    if (primary) {
      const s=b.services.find(s=>s.id===cmd.planId);
      const h=primary.unit==='h';
      const value=h?fromTicks(primary.interval,'h'):Number(primary.interval);
      delete s.hours; delete s.days;
      Object.assign(s,{[h?'hours':'days']:value,customUnit:h?'h':'days',customInterval:value,
        annual:false,calendarMonths:null,source:'Własny'});
    }
    return;
  }
  if (cmd.kind==='interval') {
    keys(cmd,['kind','bikeId','planId','unit','interval','confirmed']);
    const s=b.services.find(s=>s.id===cmd.planId);
    check(s && item && cmd.confirmed===true && ['d','h'].includes(cmd.unit) &&
      isCustomInterval(readTicks(cmd.interval,cmd.unit),cmd.unit),'interval');
    const value=cmd.unit==='d'?Number(cmd.interval):fromTicks(cmd.interval,'h');
    const unit=cmd.unit==='d'?'days':'h';
    delete s.hours; delete s.days;
    Object.assign(s,{[unit==='h'?'hours':'days']:value,customUnit:unit,customInterval:value,
      annual:false,calendarMonths:null,source:'Własny'});
    const adapted=adaptLegacyService(b,s,{timeZone:model.timeZone});
    check(adapted.plan.override?.conditions.length===1,'invalidInterval');
    const km=item.plan.override?.conditions.find(c=>c.unit==='km');
    if (km) adapted.plan.override.conditions.push(km);
    Object.assign(item.plan,{revision,conditions:[],override:adapted.plan.override});
    item.sourceClass='user';
  } else if (cmd.kind==='distance') {
    keys(cmd,['kind','bikeId','planId','interval','confirmed']);
    check(item && cmd.confirmed===true,'distance');
    if (cmd.interval==='0') {
      // Only remove an explicit extra distance rule. Preserve a replacement
      // in hours/days, the historical measurements and the original W1 options.
      const override=item.plan.override;
      check(override?.conditions.some(c=>c.unit==='km' && c.anchorId==='distance-start'),'distance');
      override.conditions=override.conditions.filter(c=>c.unit!=='km');
      if (!override.conditions.length) {
        check(override.kind==='add','missingReplacement');
        delete item.plan.override;
      }
      delete item.anchors['distance-start'];
      delete item.observation;
      item.distanceFromService=false;
      item.plan.revision=revision;
      return;
    }
    check(isCustomInterval(readTicks(cmd.interval,'km'),'km'),'distance');
    const start=projectHistory(bike.history).reading.counters.km;
    check(start!==null,'missingKm');
    const {plan,anchors}=item;
    const kind=plan.override?.kind ?? 'add';
    const conditions=(plan.override?.conditions ?? []).filter(c=>c.unit!=='km');
    check(!plan.conditions.some(c=>c.unit==='km'),'duplicateKm');
    plan.override={kind,conditions:[...conditions,{id:'km',unit:'km',interval:cmd.interval,anchorId:'distance-start',origin:'user'}]};
    anchors['distance-start']={id:'distance-start',kind:'observation',settingId:op.id,counters:{km:start}};
    item.observation={cycle:plan.cycleAnchorId,anchor:structuredClone(anchors['distance-start'])};
    item.distanceFromService=false;
    plan.revision=revision;
    check(evaluate(plan,anchors,null,0).valid,'invalidPlan');
  } else if (cmd.kind==='plan') {
    keys(cmd,['kind','bikeId','planId','actionId','scopeId','slotId','mountId','mode','conditions']);
    check(!item && validId(cmd.actionId) && validId(cmd.scopeId) && Array.isArray(cmd.conditions),'plan');
    const {kind,...body}=cmd;
    if (cmd.mountId!==undefined || cmd.slotId!==undefined) {
      check(validId(cmd.mountId) && validId(cmd.slotId) && projectHistory(bike.history).rows.findLast(
        r=>r.original.kind==='mount' && r.original.slotId===cmd.slotId)?.original.mountId===cmd.mountId,'mount');
    }
    const conditions=cmd.conditions.map(c=>{
      keys(c,['id','unit','interval','warning','startAtMount']);
      check(validId(c.id) && (c.startAtMount===undefined || typeof c.startAtMount==='boolean'));
      return {...c,origin:'user',anchorId:'service-baseline'};
    });
    const plan={...body,conditions,profileId:model.profileId,timeZone:model.timeZone,revision};
    check(evaluate(plan,{},null,0).valid,'invalidPlan');
    bike.plans.push({plan,anchors:{},issues:[],sourceClass:'user'});
  } else throw Error('unknownCommand');
}

// The previous installation comes from the journal immediately before this
// mount, never from a matching label or an unrelated bike's history.
export function priorMount(ops,bikeId,id) {
  const index=ops.findIndex(({change:c})=>c.kind==='shell' && c.bikeId===bikeId &&
    c.mounts?.some(m=>m.id===id));
  check(index>=0,'unknownMount');
  return index;
}

function undoMount(model,g,cmd,revision,prior) {
  const {bikeId,id,confirmedMountId}=cmd;
  const bike=model.bikes.find(b=>b.bikeId===bikeId);
  const b=g.bikes[bikeId];
  const event=projectHistory(bike.history).rows.find(r=>r.original.id===id)?.original;
  check(event?.kind==='mount' && cmd.confirmed===true && cmd.expected===event.revision,'unknownMount');
  const slot=event.slotId;
  const installed=projectHistory(bike.history).rows.filter(r=>r.original.kind==='mount' && r.original.slotId===slot);
  check(installed.at(-1)?.original.id===id && (installed.at(-2)?.original.mountId??null)===confirmedMountId,'inactiveMount');
  check(prior && prior.equipment && prior.plans.length,'unknownMount');
  const entry=b.history.find(x=>x.id===id && x.kind==='replacement');
  check(entry && b.equipment,'unknownMount');
  // Do not discard later settings, assign dependent services to another
  // installation or infer the basis of a newly introduced plan.
  const current=bike.plans.filter(item=>item.plan.mountId===id);
  check(current.length===prior.plans.length && !projectHistory(bike.history).rows.some(
    r=>r.original.kind==='service' && r.original.mountId===id),'dependentService');
  for (const old of prior.plans) {
    const key=old.plan.planId;
    const item=current.find(x=>x.plan.planId===key);
    const service=b.services.find(s=>s.id===key);
    const before=prior.services.find(s=>s.id===key);
    check(item && before && service?.lastEventId===id && item.plan.revision===prior.revision &&
      (old.plan.mountId??null)===confirmedMountId,'dependentService');
    old.plan.revision=revision;
    old.plan.timeZone=model.timeZone;
    bike.plans[bike.plans.indexOf(item)]=old;
    b.services[b.services.indexOf(service)]=before;
  }
  bike.history=removeEvent(bike.history,{profileId:model.profileId,bikeId,id},cmd.expected,confirmedMountId);
  b.equipment[slot]=prior.equipment;
  // Retain the actual expenditure once. Original W1 entry, mount counters
  // and revisions remain in the journal and the tombstoned mount.
  if (!entry.costRemoved && (entry.partsCost || entry.laborCost)) {
    const cents=Math.round((entry.partsCost??0)*100)+Math.round((entry.laborCost??0)*100);
    b.history[b.history.indexOf(entry)]={id,kind:'cost',date:entry.date,title:entry.title,
      note:entry.note??'',amount:cents/100,currency:entry.currency};
  } else b.history.splice(b.history.indexOf(entry),1);
}

function replay(model,g,ops,seed) {
  const undo=new Map();
  for (const {change:c} of ops) if (c.kind==='undoMount') {
    const index=priorMount(ops,c.bikeId,c.id);
    if (!undo.has(index)) undo.set(index,[]);
    undo.get(index).push(c.id);
  }
  const snapshots=new Map();
  for (const [index,op] of ops.entries()) {
    const c=op.change;
    for (const id of undo.get(index)??[]) {
      const slot=c.mounts.find(m=>m.id===id).slotId;
      const b=g.bikes[c.bikeId];
      const bike=model.bikes.find(x=>x.bikeId===c.bikeId);
      const services=b.services.filter(s=>s.id.replace(/^cfg-/,'').split('-')[0]===slot);
      const plans=bike.plans.filter(x=>services.some(s=>s.id===x.plan.planId));
      snapshots.set(key(c.bikeId,id),structuredClone({equipment:b.equipment?.[slot],services,plans,revision:index+2}));
    }
    if (c.kind==='planV1') {
      keys(c,['kind','bikeId','planId','revision','planRevision','mount','component','from','catalogue','rule','confirmed']);
      acceptPlan(model,g,c,index+2);
    } else if (c.kind==='reconcilePlansV1') {
      keys(c,['kind','revision','issues','confirmed']);
      reconcilePlans(model,g,c,index+2,JSON.parse(seed.data),ops.slice(0,index));
    } else if (c.kind==='undoMount') undoMount(model,g,c,index+2,snapshots.get(key(c.bikeId,c.id)));
    else apply(model,g,op,index+2);
  }
}

export function materialize(profileId,seed,timeZone,ops=[]) {
  check(isTimeZone(timeZone),'confirmZone');
  checkJSON(seed); checkJSON(ops);
  const g=validateGarage(seed.data);
  const initial=JSON.stringify(g);
  const model={schema:2,profileId,timeZone,autoApply:false,issues:[],bikes:[]};
  for (const b of Object.values(g.bikes)) {
    if (!validId(b.id)) model.issues.push({bikeId:b.id,reason:'localIdOnly'});
    const bike=legacyBike(profileId,b,timeZone,seed.distance,model.issues);
    for (const item of bike.plans) {
      item.linked=!model.issues.some(i=>i.bikeId===b.id && i.item===item.plan.planId && i.reason==='unlinkedBaseline');
      if (!item.linked) item.originalBaseline=structuredClone(item.anchors['service-baseline']);
      item.plan.revision=1;
    }
    model.bikes.push(bike);
  }
  replay(model,g,ops,seed);
  for (const bike of model.bikes) {
    bike.projection=projectHistory(bike.history);
    for (const item of bike.plans) {
      const {plan}=item;
      const conditions=plan.override?.kind==='replace'?plan.override.conditions:
        [...plan.conditions,...(plan.override?.conditions ?? [])];
      item.byUnit=Object.fromEntries(conditions.map(c=>[c.unit,c.id]));
      check(fits(item) && Object.keys(item.byUnit).length===conditions.length && conditions.length<=4,'planLimit');
    }
    for (const row of bike.history.revisions) check(fits(row),'eventLimit');
  }
  const data=JSON.stringify(g);
  if (data!==initial) validateGarage(data);
  return {model,data:data===initial?seed.data:data};
}

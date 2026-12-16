import {evaluate} from './evaluate.mjs';
import {ENGINE_VERSION} from './models.mjs';
import {defaultWarning,toTicks} from './units-calendar.mjs';

// Compile only the evaluator's finite civil-time transitions. Never extrapolate counters.
export function noticeItem({plan,anchors,reading},lead,allowed,now) {
  const assess=(p,t)=>evaluate(p,anchors,reading,t);
  const initial=assess(plan,now);
  if(!initial.valid || !initial.monitored)return null;
  const delivery=structuredClone(plan);
  for(const c of [...delivery.conditions,...(delivery.override?.conditions??[])]) {
    const field={h:'hours',km:'km',month:'days',d:'days'}[c.unit];
    if(lead[field]==null)continue;
    const requested=toTicks(String(lead[field]),field==='days'?'d':c.unit);
    if(requested===null)continue;
    const visible=c.warning??defaultWarning(BigInt(c.interval),c.unit);
    if(BigInt(requested)<BigInt(visible))c.warning=requested;
  }
  const timeline=[];
  for(let t=now;t!==null;) {
    const visible=t===now?initial:assess(plan,t);
    const filtered=assess(delivery,t);
    if(!filtered.valid)return null;
    const status=visible.status;
    const phase=status && filtered.status===status ? status : 0;
    const previous=timeline.at(-1);
    if(!previous || previous.phase!==phase || previous.status!==status)
      timeline.push({at:t,phase,status});
    const next=[visible.nextCalendarBoundary,filtered.nextCalendarBoundary].filter(v=>v!==null && v>t);
    t=next.length?Math.min(...next):null;
  }
  return {bike:plan.bikeId,service:plan.planId,cycle:JSON.stringify([plan.bikeId,plan.planId,
    plan.mountId??null,plan.cycleAnchorId??null]),allowed,timeline,reasons:initial.reasons};
}

export function noticeSnapshot(head,identity,preferences,lead,phases,now,monitored) {
  const allowed=[preferences.warn,preferences.danger,preferences.danger];
  const items=[];
  for(const bike of head.model.bikes)for(const item of bike.plans){
    if(!monitored(bike.bikeId,item.plan.planId))continue;
    const entry=noticeItem({...item,reading:bike.projection.reading},lead,allowed,now);
    if(entry)items.push(entry);
  }
  return {...identity,schema:2,engine:ENGINE_VERSION,revision:head.revision,generation:head.epoch??'initial',
    background:false,enabled:preferences.system,phases,items};
}

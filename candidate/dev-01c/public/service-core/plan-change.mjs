import {adaptLegacyService} from './legacy-138.mjs';
import {binding} from './catalogue.mjs';
import {evaluate} from './evaluate.mjs';

// Immutable semantics for planV1. Advance this on any template release.
// Only live acceptance depends on the current release, never historical replay.
export {templateRevision} from './catalogue.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const requirePlan=ok=>{if(!ok)throw Error('planConflict');};
const custom=s=>s.customInterval!=null || s.source==='Własny';
export const ruleOf=s=>({hours:s.hours??null,days:s.days??null,
  months:s.calendarMonths??(s.annual?12:null)});
const baseline=(b,s,p)=>adaptLegacyService(b,s,{timeZone:p.timeZone}).plan.conditions;
const slot=id=>id.slice(4).split('-')[0];
const component=(b,id)=>b.equipment?.[slot(id)]??null;
function validateRule(rule){
  const {hours,days,months}=rule;
  const positive=v=>Number.isSafeInteger(v)&&v>0;
  requirePlan(same(rule,{hours,days,months}) && (hours===null?
    positive(days)&&months===null : positive(hours)&&days===null&&(months===null||positive(months))));
}
function assign(s,rule) {
  delete s.hours;
  delete s.days;
  if(rule.hours!==null)s.hours=rule.hours;
  if(rule.days!==null)s.days=rule.days;
  Object.assign(s,{annual:rule.months===12,calendarMonths:rule.months,source:'Orientacyjny',manual:null});
}

// A proposal is tied to one saved garage, plan and installed instance.
export function proposal(b,p,template,revision,profileId='guest',epoch) {
  const id=p.planId;
  const s=b.services.find(x=>x.id===id);
  if(!s || id!=='cfg-'+template.k || custom(s) || p.override ||
     !same(baseline(b,s,p),p.conditions) || same(ruleOf(s),ruleOf(template)))return null;
  const rule=ruleOf(template);
  validateRule(rule);
  return {kind:'planV1',bikeId:b.id,planId:id,revision,planRevision:p.revision,
    mount:p.mountId??null,component:structuredClone(component(b,id)),from:ruleOf(s),
    catalogue:binding(id,component(b,id),rule,profileId,epoch),rule};
}

export function acceptPlan(model,g,c,revision){
  const b=g.bikes[c.bikeId];
  const item=model.bikes.find(x=>x.bikeId===c.bikeId)?.plans.find(x=>x.plan.planId===c.planId);
  const p=item?.plan;
  const s=b?.services.find(x=>x.id===c.planId);
  requirePlan(s && p && p.bikeId===b.id && s.id.startsWith('cfg-') && c.confirmed===true &&
    typeof c.catalogue==='string' && c.catalogue.length>0 && c.revision===revision-1 &&
    p.revision===c.planRevision && !p.override && !custom(s) &&
    (p.mountId??null)===c.mount && same(c.component,component(b,s.id)) &&
    same(c.from,ruleOf(s)) && same(baseline(b,s,p),p.conditions) && !same(c.rule,c.from));
  validateRule(c.rule);
  assign(s,c.rule);
  const adapted=adaptLegacyService(b,s,{timeZone:p.timeZone});
  p.conditions=adapted.plan.conditions;
  p.revision=revision;
  requirePlan(evaluate(p,item.anchors,null,0).valid);
  item.legacy={...item.legacy,originalSource:s.source,originalManual:null};
  item.sourceClass='legacy-estimate';
}

// Review only representable automatic rules. User replacements are deliberately
// richer than the W1 projection and are never flattened into a template.
export function reviewPlans(model,g,seed,ops){
  const issues=[];
  for(const bike of model.bikes){
    const b=g.bikes[bike.bikeId];
    for(const {plan:p} of bike.plans){
      const id=p.planId;
      if(!id.startsWith('cfg-') || p.override?.kind==='replace')continue;
      const s=b.services.find(x=>x.id===id);
      if(!s || same(baseline(b,s,p),p.conditions))continue;
      const original=seed.bikes[b.id]?.services.find(x=>x.id===id);
      const old=seed.bikes[b.id];
      // Only a confirmed migration, a unique metadata edit and unchanged
      // revision/instance qualify. No inference from current W1 or W2 alone.
      const edits=ops.map(op=>op.change).filter(c=>c.bikeId===b.id && c.kind==='shell' &&
        c.fields?.services?.some(x=>x.id===id));
      const edit=edits[0];
      const saved=edit?.fields.services.find(x=>x.id===id);
      const known=!!(original && !custom(original) && !custom(s) && !p.override &&
        p.revision===1 && !p.mountId && edits.length===1 && !edit.mounts?.length &&
        component(old,id)?.model && component(b,id)?.model &&
        !same(component(old,id),component(b,id)) && same(component(edit.fields,id),component(b,id)) &&
        same(ruleOf(saved),ruleOf(s)) && same(baseline(old,original,p),p.conditions) &&
        p.conditions.length && original.lastEventId===s.lastEventId &&
        original.lastDate===s.lastDate && original.lastHours===s.lastHours);
      issues.push({bikeId:b.id,planId:id,from:ruleOf(s),restore:known?ruleOf(original):null});
    }
  }
  return issues;
}

export function reconcilePlans(model,g,c,revision,seed,ops){
  const issues=reviewPlans(model,g,seed,ops);
  requirePlan(c.confirmed===true && c.revision===revision-1 && issues.length &&
    same(c.issues,issues) && issues.every(x=>x.restore));
  for(const issue of issues){
    const b=g.bikes[issue.bikeId];
    const s=b.services.find(x=>x.id===issue.planId);
    const original=seed.bikes[b.id].services.find(x=>x.id===s.id);
    for(const key of ['hours','days','annual','calendarMonths','manual','source']){
      if(Object.hasOwn(original,key))s[key]=original[key];
      else delete s[key];
    }
  }
}

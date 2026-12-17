import {data} from './catalogue-data.mjs';
import {release} from './catalogue-release.mjs';
import {toTicks,isTimeZone} from './units-calendar.mjs';

function freeze(value){
  if(value && typeof value==='object'){
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
freeze(data);
const norm=s=>s.normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase();
const owns=(obj,key)=>Object.hasOwn(obj,key);
const yearOf=value=>typeof value==='number' || typeof value==='string'
  ? (/^[1-9]\d{3}$/.test(String(value))?Number(value):null) : null;

// No prefix, token or ordering of the source rows may resolve an identity.
export function directory(source){
  const names=new Map(Object.entries(source.brands).map(([name,id])=>[id,name]));
  const rows=source.models.map(model=>{
    const manufacturer=names.get(model.brand);
    const variants=source.variants.filter(v=>v.model===model.id);
    const alias=source.aliases.filter(a=>[model.id,model.brand].includes(a.target)).map(a=>a.text);
    return freeze({...model,manufacturer,variants,
      search:norm([manufacturer,model.name,...alias,...variants.map(v=>v.code)].join(' '))});
  });
  function search(category,text='',brand=''){
    const tokens=norm(text).split(' ');
    return rows.filter(r=>r.category===category && (!brand || brand===r.manufacturer) &&
      tokens.every(t=>r.search.includes(t)));
  }
  function resolve(slot,part){
    if(typeof part?.model!=='string' || !part.model)return {status:'unknown'};
    const year=yearOf(part.year);
    const candidates=rows.filter(r=>r.category===slot &&
      (part.model===r.manufacturer+' '+r.name || part.model.startsWith(r.manufacturer+' '+r.name+' ')));
    const exact=candidates.filter(r=>{
      const name=r.manufacturer+' '+r.name;
      return part.model===name ||
        (owns(part,'modelCode') && r.variants.some(v=>v.code===part.modelCode && part.model===name+' '+v.code)) ||
        (year && part.model===name+' '+year &&
        source.estimates.some(e=>e.model===r.id && e.year===year && e.match===part.model && e.type===part.type));
    });
    if(!exact.length)return {status:candidates.length?'candidate':'unknown'};
    if(exact.length!==1)return {status:'ambiguous'};
    const row=exact[0];
    if(owns(part,'catalogModel') && part.catalogModel!==row.id)return {status:'conflict'};
    const coded=owns(part,'modelCode');
    if(coded && (typeof part.modelCode!=='string'||!part.modelCode.trim()))return {status:'conflict'};
    const options=row.variants.filter(v=>!coded || v.code===part.modelCode);
    if(coded && !options.length)return {status:'conflict'};
    if(options.length>1)return {status:'ambiguous'};
    if(options.length && !coded)return {status:'candidate'};
    const variant=options[0]??null;
    if(owns(part,'catalogVariant') && (!variant || part.catalogVariant!==variant.id))return {status:'conflict'};
    for(const key of ['generation','market','spring','year','type']){
      const required=variant?.[key]??row[key];
      if(required!=null && (key==='year'?year!==yearOf(required):part[key]!==required))return {status:'conflict'};
      if(key!=='type' && owns(part,key) && required==null &&
        !(key==='year' && year && source.estimates.some(e=>e.model===row.id && e.year===year &&
          e.match===part.model && e.type===part.type)))return {status:'candidate'};
    }
    return {status:'exact',row:{...row,variant}};
  }
  return {search,resolve,identify:(slot,part)=>resolve(slot,part).row??null};
}
export const {search,identify,resolve}=directory(data);
export function conditions(items,mode,zone){
  if(!Array.isArray(items)||!items.length||items.length>4||!['ANY','ALL'].includes(mode)||!isTimeZone(zone))throw Error('catalogue');
  const ids=new Set(),units=new Set();
  return items.map(({id,value,unit})=>{
    if(unit==='m')unit='month';
    const interval=toTicks(value,unit);
    if(!interval||interval==='0'||typeof id!=='string'||!id.trim()||ids.has(id)||units.has(unit))throw Error('catalogue');
    ids.add(id);units.add(unit);
    return {id,unit,interval};
  });
}
export function estimate(part,activity){
  const hit=identify('fork',part);
  if(!hit || ['generation','spring','market','modelCode'].some(k=>Object.hasOwn(part,k)))return null;
  const year=yearOf(part.year);
  if(!year)return null;
  const matches=data.estimates.filter(r=>r.model===hit.id && r.match===part.model &&
    r.type===part.type && r.year===year && r.activity===activity && r.variant===null);
  return matches.length===1?matches[0]:null;
}
export async function intact(){
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)));
  return release===data.release+'-'+Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}

// Live guards only. The operation retains its own values for offline replay.
export const templateRevision='B-heuristics-1';
export function binding(id,part,rule,profileId,epoch){
  const hit=identify(id.slice(4).split('-')[0],part);
  const entry=estimate(part,id);
  return JSON.stringify([1,release,templateRevision,profileId,epoch??null,id,
    hit?.id??null,hit?.variant?.id??null,entry?.id??null,entry?.revision??null,'estimate',rule]);
}
export function localCatalogue(url){
  return ['http:','https:'].includes(url.protocol) &&
    ['127.0.0.1','localhost','[::1]'].includes(url.hostname);
}

// Uncontrolled local pages use a direct module request under the offline CSP.
// A controlled page must never fall back to this route after a failed challenge.
async function directMarker(nonce){
  const url=new URL('./catalogue-release.mjs',import.meta.url);
  url.searchParams.set('check',nonce);
  const marker=await import(url.href);
  const [timing]=performance.getEntriesByName(url.href,'resource');
  return marker.release===release && timing?.workerStart===0 &&
    timing.transferSize>0 && !timing.redirectStart;
}

export async function currentBinding(change,profileId,epoch){
  if(!localCatalogue(location))return false;
  const sw=navigator.serviceWorker, controller=sw?.controller;
  let changed=false,timer,port,registration;
  const invalidate=()=>{changed=true;};
  const stable=()=>!changed && controller===sw?.controller && (!controller ||
    (controller.state==='activated' && registration?.active===controller &&
     !registration.installing && !registration.waiting));
  async function verify(){
    const entry=estimate(change.component,change.planId);
    const rule=change.rule;
    if(entry && (entry.conditions[0].interval!==String(rule.hours*10) || rule.days!==null || rule.months!==null))
      return false;
    if(change.catalogue!==binding(change.planId,change.component,rule,profileId,epoch) || !await intact())return false;
    const nonce=crypto.randomUUID();
    if(!controller)return await directMarker(nonce) && stable();
    if(controller.scriptURL!==new URL('../service-notice-worker.js',import.meta.url).href)return false;
    registration=await sw.getRegistration();
    if(!stable())return false;
    registration.addEventListener('updatefound',invalidate);
    const channel=new MessageChannel();
    port=channel.port1;
    const policy='catalogue-network-v1';
    const result=await new Promise(resolve=>{
      port.onmessage=e=>resolve(e.data);
      port.onmessageerror=()=>resolve(false);
      controller.postMessage({type:policy,nonce},[channel.port2]);
    });
    return stable() && result?.policy===policy && result.nonce===nonce && result.release===release;
  }
  sw?.addEventListener('controllerchange',invalidate);
  try{
    return await Promise.race([verify(),new Promise(resolve=>{timer=setTimeout(()=>resolve(false),5000);})]);
  }catch{return false;}
  finally{
    changed=true;
    clearTimeout(timer);
    port?.close();
    registration?.removeEventListener('updatefound',invalidate);
    sw?.removeEventListener('controllerchange',invalidate);
  }
}

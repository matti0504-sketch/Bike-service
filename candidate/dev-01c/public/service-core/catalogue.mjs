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
const names=new Map(Object.entries(data.brands).map(([name,id])=>[id,name]));
const rows=data.models.map(model=>{
  const brand=names.get(model.brand);
  const variant=data.variants.find(v=>v.model===model.id);
  const alias=data.aliases.filter(a=>[model.id,model.brand].includes(a.target)).map(a=>a.text);
  return freeze({...model,manufacturer:brand,variant:variant??null,
    search:norm([brand,model.name,...alias].join(' '))});
});
export function search(category,text='',brand=''){
  const tokens=norm(text).split(' ');
  return rows.filter(r=>r.category===category && (!brand || brand===r.manufacturer) &&
    tokens.every(t=>r.search.includes(t)));
}
export function identify(slot,part){
  if(!part?.model)return null;
  const matches=rows.filter(r=>r.category===slot &&
    (part.model===r.manufacturer+' '+r.name || part.model.startsWith(r.manufacturer+' '+r.name+' ')));
  const hit=matches.sort((a,b)=>b.name.length-a.name.length)[0];
  if(!hit || matches[1]?.name.length===hit.name.length)return null;
  if(Object.hasOwn(part,'modelCode') && part.modelCode!==hit.variant?.code)return null;
  if(part.catalogModel && part.catalogModel!==hit.id)return null;
  if(part.catalogVariant && part.catalogVariant!==hit.variant?.id)return null;
  return hit;
}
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
  return data.estimates.find(r=>r.model===hit.id && r.match===part.model && r.type===part.type &&
    (part.year==null || String(part.year)===String(r.year)) && r.activity===activity)??null;
}
export async function intact(){
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)));
  return release===data.release+'-'+Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}

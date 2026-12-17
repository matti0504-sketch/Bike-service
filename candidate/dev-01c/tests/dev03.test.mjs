import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {data} from '../public/service-core/catalogue-data.mjs';
import {conditions,estimate,search,identify,intact} from '../public/service-core/catalogue.mjs';
const read=f=>JSON.parse(readFileSync(new URL('../'+f,import.meta.url)));
test('A1 release digest, reversible origins, aliases, codes and non-reuse',async()=>{
  assert(await intact());
  const map=read('DEV-03-mapa-identyfikatorow.json');
  const ids=new Set([...map.retired,...Object.values(data.brands)]);
  const sources=new Map();
  for(const row of data.models){
    assert(!ids.has(row.id));ids.add(row.id);
    assert(data.categories.includes(row.category));
    assert(map.locations[row.id].length);
    for(const [h,k,b,n] of map.locations[row.id]){
      if(!sources.has(h))sources.set(h,read('catalogue/raw/'+h+'.json'));
      assert.equal(sources.get(h)[k][b].split('|')[n],row.name);
      assert.equal(row.brand,data.brands[b]);
    }
  }
  assert.equal(search('motor','EP8 ').length,2);
  assert.equal(search('fork','ohlins rxf36').length,1);
  assert.equal(identify('motor',{model:'Shimano EP8 (DU-EP800)',modelCode:'DU-EP801'}),null);
  assert.equal(identify('fork',{model:'custom'}),null);
  for(const v of data.variants)assert(ids.has(v.model));
  for(const a of data.aliases)assert(ids.has(a.target));
  assert.equal(data.autoApply,false);
});
test('A2 canonical units, mode, zone, limits and duplicates',()=>{
  const all=['h','km','d','m'].map(unit=>({id:unit,unit,value:'2'}));
  for(const mode of ['ANY','ALL'])assert.deepEqual(conditions(all,mode,'Europe/Warsaw').map(i=>i.interval),['20','2000000','2','2']);
  for(const items of [[],[...all,all[0]],[all[0],all[0]],[all[0],{...all[1],id:'h'}],[{...all[2],value:'0'}],[{...all[3],value:'120000'}]])
    assert.throws(()=>conditions(items,'ANY','UTC'));
  assert.throws(()=>conditions(all,'ANY','bad'));
});
test('B1 blocked overlay never feeds proposals, generation and user labels cannot grant authority',()=>{
  const research=read('catalogue/research.json'),map=read('DEV-03-mapa-identyfikatorow.json');
  assert.equal(research.approved.length,0);
  assert.equal(Object.keys(map.legacyQuality).length,755);
  for(const x of read('DEV-03-rejestr-konfliktow.json'))assert(!x.activationAllowed && map.legacyQuality[x.id]);
  for(const r of research.rules)assert(!r.activationAllowed && research.documents.some(d=>d.id===r.document));
  const part={type:'Amortyzowany',model:'FOX 36 2024',approved:true,source:'Producent'};
  assert.equal(estimate(part,'cfg-fork-full').status,'estimate');
  for(const field of ['modelCode','year','generation','market','spring','catalogModel'])
    assert.equal(estimate({...part,[field]:'unknown'},'cfg-fork-full'),null);
  assert.equal(estimate(part,'cfg-fork-small'),null);
  assert.throws(()=>{data.estimates[0].status='approved'});
});

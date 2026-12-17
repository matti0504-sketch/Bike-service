import test from 'node:test';
import assert from 'node:assert/strict';
import {directory,estimate,identify,resolve,binding} from '../public/service-core/catalogue.mjs';
import {labels} from '../public/service-core/editor-text.mjs';

const fox={model:'FOX 36',type:'Amortyzowany'};
const part={...fox,model:'FOX 36 2024'};
const id='cfg-fork-full';
test('QA-03-01 no persistent ID for arbitrary suffixes or qualifiers',()=>{
  assert.equal(resolve('fork',fox).status,'exact');
  for(const suffix of [' Special',' Gen 3',' 2024',' 2024 unknown',' 2029',' 2024 2025',' XYZ']){
    const value={...fox,model:fox.model+suffix};
    assert.equal(resolve('fork',value).status,'candidate');
    assert.equal(identify('fork',value),null);
  }
  for(const field of ['generation','spring','market','modelCode','catalogVariant','catalogModel'])
    assert.equal(identify('fork',{...fox,[field]:'x'}),null);
  assert.equal(identify('fork',{model:42}),null);
  assert.equal(identify('motor',{model:'Shimano EP8 (DU-EP800) Next',modelCode:'DU-EP800'}),null);
});
const model={name:'Fixture',brand:'B',category:'fork',id:'M'};
const make=variants=>directory({brands:{Test:'B'},models:[model],variants,aliases:[],estimates:[]});
const options=['A','B'].map(code=>({model:'M',id:'V'+code,code}));
test('QA-03-02 explicit variant disambiguates siblings independent of order',()=>{
  const base={model:'Test Fixture'};
  for(const variants of [options,[...options].reverse()]){
    const db=make(variants);
    assert.equal(db.resolve('fork',base).status,'ambiguous');
    for(const v of variants){
      assert.equal(db.identify('fork',{...base,modelCode:v.code}).variant.id,v.id);
      assert.equal(db.identify('fork',{model:'Test Fixture '+v.code,modelCode:v.code}).variant.id,v.id);
      assert.equal(db.identify('fork',{model:'Test Fixture '+v.code,modelCode:'wrong'}),null);
      assert.equal(db.search('fork',v.code)[0].variants.length,2);
    }
    for(const bad of [{modelCode:'BAD'},{modelCode:'A',catalogVariant:'VB'},{modelCode:null},{modelCode:'B',generation:'unknown'}])
      assert.equal(db.identify('fork',{...base,...bad}),null);
  }
  assert.equal(make([options[0]]).resolve('fork',base).status,'candidate');
  assert.equal(make([...options,{...options[0],id:'VC'}]).resolve('fork',{...base,modelCode:'A'}).status,'ambiguous');
});
test('QA-03-03 year is independent from display text and fallback',()=>{
  for(const year of [undefined,null,'','unknown',2025,'2024 ',[2024],0]){
    assert.equal(estimate({...part,year},id),null);
  }
  assert.equal(estimate(part,id),null);
  const rule={hours:125,days:null,months:null};
  assert.equal(JSON.parse(binding(id,part,rule,'guest'))[8],null);
  for(const year of [2024,'2024'])assert.equal(estimate({...part,year},id).status,'estimate');
  assert.equal(estimate({...part,year:2024,model:'FOX 36 2024 SE'},id),null);
  assert.equal(labels.catalogueUnavailable.split('|').filter(Boolean).length,7);
});

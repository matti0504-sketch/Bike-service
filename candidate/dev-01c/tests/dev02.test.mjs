import test from 'node:test';
import assert from 'node:assert/strict';
import {evidenceFor,provenInterval} from '../public/service-core/evidence.mjs';
import {sourceClass} from '../public/service-core/local.mjs';

const conditions=[{unit:'h',interval:'2000'}];
const row={serviceId:'cfg-fork-full',part:'fork',variant:{id:'V',code:'X',model:'Test X',type:'air'},
  interval:{approved:true,documentId:'D',revision:'1',section:'ABC',url:'https://example.invalid/',conditions}};
const bike={equipment:{fork:{model:'Test X',type:'air'}}};
const match=(modelCode,catalog=[row])=>evidenceFor({equipment:{fork:{...bike.equipment.fork,modelCode}}},row.serviceId,catalog);

test('DEV02-Z1 explicit conflicting or malformed code defeats matching name',()=>{
  for(const code of ['Y','',null,'x',false,{}]){
    assert.equal(match(code),null);
    assert.equal(provenInterval(match(code),conditions,'ANY'),null);
  }
});
test('DEV02-Z2 exact code and legacy absent code still match only a unique variant',()=>{
  assert.equal(match('X'),row);
  assert.equal(evidenceFor(bike,row.serviceId,[row]),row);
  assert.equal(match('X',[row,row]),null);
  assert.equal(evidenceFor(bike,row.serviceId),null);
});
test('DEV02-Z3 mismatch stays estimated, override keeps precedence',()=>{
  const plan={mode:'ANY',conditions};
  const source=(code,p)=>sourceClass(match(code),{plan:p},{valid:true});
  assert.equal(source('Y',plan),'estimate');
  assert.equal(source('X',plan),'verified');
  assert.equal(source('X',{...plan,override:{kind:'replace',conditions}}),'own');
});

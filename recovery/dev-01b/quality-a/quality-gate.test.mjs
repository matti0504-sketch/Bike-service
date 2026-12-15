import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {qualityDecision} from './quality-gate.mjs';
const q=JSON.parse(fs.readFileSync(new URL('./quality-overlay.json',import.meta.url)));
test('755 unique review entries',()=>{assert.equal(q.length,755);assert.equal(new Set(q.map(x=>x.recordId)).size,755)});
test('all inherited records blocked',()=>{for(const x of q){const d=qualityDecision({id:x.recordId},q);assert.equal(d.autoApply,false);assert.equal(d.workshopEligible,false)}});
test('unknown record blocked',()=>assert.deepEqual(qualityDecision({id:'unknown'},q).reasons,['missing_review']));
test('forged approval blocked',()=>assert.equal(qualityDecision({id:'x',autoApply:true},[{recordId:'x',autoApply:true}]).autoApply,false));

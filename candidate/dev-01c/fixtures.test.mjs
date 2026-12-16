import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { adaptLegacyGarage } from './public/service-core/legacy-138.mjs';

const sample = JSON.parse(readFileSync(new URL(
  '../../recovery/dev-01b/stage-b/przykladowy-garaz.json', import.meta.url
)));
const options = { timeZone: 'Europe/Warsaw' };

for (const variant of ['empty', 'two bikes with shared service IDs']) {
  test(variant, () => {
    const garage = structuredClone(sample);
    const bike = garage.bikes[garage.activeBike];
    if (variant === 'empty') {
      bike.services = [];
    } else {
      garage.bikes.synthetic = { ...structuredClone(bike), id: 'synthetic', name: 'Test' };
      assert.ok(bike.services.length);
    }
    const before = structuredClone(garage);
    const plans = adaptLegacyGarage(garage, options);
    assert.equal(plans.length, variant === 'empty' ? 0 : 2 * bike.services.length);
    assert.deepEqual(garage, before);
  });
}

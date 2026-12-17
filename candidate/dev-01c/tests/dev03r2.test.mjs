import test from 'node:test';
import assert from 'node:assert/strict';
import {localCatalogue} from '../public/service-core/catalogue.mjs';
test('QA06 W2 catalogue only on HTTP(S) loopback origins',()=>{
  for(const name of ['localhost','127.0.0.1','[::1]']){
    for(const scheme of ['http','https'])assert(localCatalogue(new URL(scheme+'://'+name+':8765/')));
  }
  for(const url of ['https://localhost.invalid','https://127.0.0.1.example.org/','https://example.org','file:///index.html','ftp://localhost','https://localhost@external.invalid'])
    assert.equal(localCatalogue(new URL(url)),false);
});

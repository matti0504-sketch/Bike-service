// Laboratory only. cancel runs inside rb-stop. Resume must use the same
// enqueue() and a fresh trusted local projection reader, never a page message.
import {ordered} from '../dev04er2/adapter.mjs';
function check(ok){if(!ok)throw Error('STOP')}
const ownerOf=(device,intent)=>JSON.stringify([device.id,intent.profile,intent.epoch,intent.generation]);
const keyOf=(device,intent,due)=>JSON.stringify([ownerOf(device,intent),intent.sequence,device.endpoint,due]);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

export function transition(store,dispatch){
  async function send(device,body){
    return dispatch(device.url,{method:'PUT',headers:{Authorization:'Bearer '+device.token,'Content-Type':'application/json'},
      signal:AbortSignal.timeout(8000),body:JSON.stringify(body)});
  }
  async function state(device){
    const r=await send(device,{id:device.id,v:2,op:'state'});
    check(r.status===200);
    const s=await r.json();
    check(s.expired===0 && typeof s.op_hash==='string' && s.op_hash.length===43);
    return s;
  }
  async function current(device,record){
    const s=await state(device);
    check(record.confirmed && record.body.id===device.id && record.body.endpoint===device.endpoint &&
      record.body.epoch===s.epoch && record.body.revision===s.revision && record.hash===s.op_hash);
    return s;
  }
  async function commit(device,intent,due,permit){
    // Use ordered's canonical receipt validation and durable reservation.
    const view=async(k,...args)=>k==='localVersion'?intent:store(k,...args);
    await ordered(view,dispatch,permit)(device.url,{method:'PUT',
      headers:{Authorization:'Bearer '+device.token,'Content-Type':'application/json'},signal:AbortSignal.timeout(8000),
      body:JSON.stringify({id:device.id,endpoint:device.endpoint,due})});
    const record=await store('r2');
    check(record.body.due===due && record.key===keyOf(device,intent,due));
    return record;
  }
  async function cancel(){
    let t=await store('r2Transition');
    if(!t)await store('r2Transition',t={phase:'stop'});
    const device=await store('device'),last=await store('r2');
    check(device?.owner==='guest' && last?.body.id===device.id && last.body.endpoint===device.endpoint);
    if(t.phase==='cancelled'){
      check(equal(t.record.body,last.body) && t.record.body.due===null);
      await current(device,t.record);
      return true;
    }
    if(t.phase==='stop'){
      const intent=await store('localVersion');
      check(intent?.profile==='guest' && last.owner===ownerOf(device,intent) &&
        Number.isSafeInteger(intent.sequence+1) && intent.sequence>=last.sequence &&
        Number.isSafeInteger(last.body.revision+1) && last.body.revision>0 &&
        Number.isSafeInteger(last.body.epoch) && last.body.epoch>0);
      // A hold forbids transferring projection data. Cancellation needs only
      // the paired identity and null, including when handoff has been disabled.
      const {profile,epoch,generation,sequence}=intent;
      t={phase:'cancel',intent:{profile,epoch,generation,sequence:sequence+1,url:device.url,projection:{}},prior:last.body};
      await store('r2Transition',t);
    }
    check(t.phase==='cancel' && (equal(last.body,t.prior) ||
      (last.body.epoch===t.prior.epoch && last.body.revision===t.prior.revision+1 &&
       last.key===keyOf(device,t.intent,null) && last.body.due===null)));
    const record=await commit(device,t.intent,null);
    check(record.body.op==='set' && record.body.revision===t.prior.revision+1);
    await current(device,record);
    await store('r2Transition',{phase:'cancelled',record});
    return true;
  }
  async function resume(read,consent){
    const t=await store('r2Transition'),device=await store('device'),last=await store('r2');
    check(t && device?.owner==='guest' && last && !await store('rollback'));
    const snapshot=await read();
    const {intent,due}=snapshot;
    async function fresh(){
      check(snapshot.controller==='139.1-CR4A/2/1' && snapshot.m08===true && snapshot.hold===false &&
        snapshot.profile==='guest' && snapshot.generation===intent.generation && intent.generation &&
        intent.profile==='guest' && intent.url===device.url && intent.projection?.profile==='guest' &&
        intent.projection.generation===intent.generation && intent.projection.epoch===intent.epoch &&
        intent.projection.sequence===intent.sequence && intent.projection.revision===intent.revision &&
        [intent.epoch,intent.sequence,intent.revision].every(n=>Number.isSafeInteger(n)&&n>0) &&
        Array.isArray(intent.projection.items) && due===(intent.projection.enabled && intent.projection.background ?
          globalThis.bsReminderPlan.next(intent.projection.items,Date.now()):null) &&
        (due===null || Number.isSafeInteger(due)) && equal(snapshot,consent) &&
        equal(await read(),snapshot) && !await store('rollback'));
    }
    await fresh();
    let permit;
    if(t.phase==='cancelled'){
      check(equal(last.body,t.record.body) && t.record.body.due===null);
      const s=await current(device,t.record);
      check(s.epoch<Number.MAX_SAFE_INTEGER);
      permit={key:keyOf(device,intent,due),state:s};
      await store('r2Transition',{phase:'rotate',snapshot,permit,prior:last.body});
    }else{
      check(t.phase==='rotate' && equal(snapshot,t.snapshot));
      permit=t.permit;
      const s=await state(device);
      check((equal(last.body,t.prior) && equal(s,permit.state)) ||
        (last.key===permit.key && last.body.op==='rotate' && last.body.previous===permit.state.op_hash &&
        (equal(s,permit.state) || (s.epoch===last.body.epoch && s.revision===1))));
    }
    await fresh();
    const record=await commit(device,intent,due,permit);
    check(record.body.op==='rotate' && record.body.revision===1);
    await current(device,record);
    await fresh();
    await store('r2Transition',null,{localVersion:{...intent,pending:false},device:{...device,last:null},
      snapshot:{profile:'guest',epoch:intent.epoch,enabled:false,background:false,items:[]}});
    return true;
  }
  return {cancel,resume};
}

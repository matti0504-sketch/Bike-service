// Laboratory only. Install as bsLocalScheduler.send inside the serialized SW
// queue after pairing. No network fallback. 'permit' is a single explicit
// takeover decision for an authenticated state and a precise local intent.
export function ordered(store,dispatch,permit=null){
  return async (url,options)=>{
    const {id,endpoint,due}=JSON.parse(options.body);
    const intent=await store('localVersion'), device=await store('device');
    if(!intent?.projection || intent.url!==url || device?.owner!==intent.profile ||
       device.id!==id || device.endpoint!==endpoint || device.url!==url || await store('rollback'))
      throw Error('context');
    const {profile,epoch,generation,sequence}=intent;
    const owner=JSON.stringify([id,profile,epoch,generation]);
    const key=JSON.stringify([owner,sequence,endpoint,due]);
    const last=await store('r2');
    let body;
    if(permit){
      if(permit.key!==key || permit.state.epoch>=Number.MAX_SAFE_INTEGER)throw Error('permit');
      body={id,endpoint,due,v:2,op:'rotate',epoch:permit.state.epoch+1,revision:1,previous:permit.state.op_hash};
      permit=null;
    }else{
      if(!last || last.owner!==owner || last.sequence>sequence)throw Error('rotation required');
      if(last.key===key) body=last.body;
      else{
        if(last.body.op==='rotate' && !last.confirmed)throw Error('verify state');
        if(last.body.revision>=Number.MAX_SAFE_INTEGER)throw Error('exhausted');
        body={id,endpoint,due,v:2,op:'set',epoch:last.body.epoch,revision:last.body.revision+1};
      }
    }
    const record={owner,key,sequence,body,confirmed:false};
    await store('r2',record,{r2Bound:true});
    const response=await dispatch(url,{...options,body:JSON.stringify(body)});
    if(response.status!==200)throw Error('not confirmed');
    const ack=await response.json();
    const canonical=JSON.stringify([2,id,body.op,body.epoch,body.revision,body.previous??null,endpoint,due]);
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical));
    const hash=btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/=/g,'').replaceAll('+','-').replaceAll('/','_');
    if(ack.epoch!==body.epoch || ack.revision!==body.revision || ack.op_hash!==hash ||
       !['applied','replay'].includes(ack.result))throw Error('wrong receipt');
    await store('r2',{...record,confirmed:true,hash});
    return response;
  };
}

// Call under the same SW queue before submitting the explicitly approved
// snapshot. A legacy 204 for the same due is not a versioned receipt.
export async function begin(store){
  const device=await store('device');
  if(!device || await store('rollback'))throw Error('context');
  await store('device',{...device,last:null});
}

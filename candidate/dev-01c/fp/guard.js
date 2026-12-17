// ADR-004 local overlay. No global fetch or real signing in this artifact.
const openGate = "slot=1 AND window_id=? AND binding=? AND enabled=1 AND hold=0 AND typeof(used)='integer' AND used BETWEEN 0 AND 3";
const sendGate = openGate+" AND delivery=1 AND used<3";
const gateExists = sql => " AND EXISTS (SELECT 1 FROM fp_gate WHERE "+sql+")";
function policy(env) {
  const x=env.ADR004;
  if(env.STOP!=="off" || !x || Object.keys(x).sort().join()!=="devices,mode,window" ||
    x.mode!=="local" || typeof x.window!=="string" || !/^[a-f0-9]{32}$/.test(x.window) ||
    !Array.isArray(x.devices) || x.devices.length!==1) return null;
  const d=x.devices[0];
  if(!d || Object.keys(d).sort().join()!=="binding,id,profile" || d.profile!=="guest" ||
    typeof d.id!=="string" || !deviceId.test(d.id) ||
    typeof d.binding!=="string" || !/^[A-Za-z0-9_-]{43}$/.test(d.binding))return null;
  return {id:d.id,args:[x.window,d.binding]};
}
async function approved(env,p){
  const row=await env.NOTICE_DB.prepare(
    "SELECT token_hash,endpoint FROM device WHERE id=?"+gateExists(openGate)
  ).bind(p.id,...p.args).first();
  if(!row || !pushEndpoint(row.endpoint))return null;
  const fingerprint=await digest(JSON.stringify(["guest",p.id,row.token_hash,row.endpoint]));
  return fingerprint===p.args[1]?row:null;
}
async function guarded(request,env){
  try{
    const p=policy(env);
    if(p)return await api(request,env,p);
  }catch{}
  return new Response(null,{status:503,headers:{"Cache-Control":"no-store"}});
}
async function tick(env){
  const p=policy(env);
  if(!p || typeof env.LAB_SINK?.fetch!=="function")return;
  const pair=await approved(env,p);
  if(!pair)return;
  await sendDue(env,Date.now(),p,pair);
}

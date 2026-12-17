var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.mjs
var allowedPushOrigins = /* @__PURE__ */ new Set([
  "https://fcm.googleapis.com",
  "https://updates.push.services.mozilla.com",
  "https://web.push.apple.com"
]);
var deviceId = /^[a-f0-9-]{36}$/;
var deviceToken = /^[a-f0-9-]{72}$/;
var encoder = new TextEncoder();
var encode = /* @__PURE__ */ __name((value) => btoa(String.fromCharCode(...value)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_"), "encode");
var digest = /* @__PURE__ */ __name(async (value) => encode(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)))), "digest");
function pushEndpoint(raw) {
  if (typeof raw !== "string" || raw.length > 1024) return;
  try {
    const url = new URL(raw);
    if (allowedPushOrigins.has(url.origin) && !url.username && !url.password && !url.hash && url.pathname.length > 1) return url;
  } catch {
  }
}
__name(pushEndpoint, "pushEndpoint");
async function authorization(endpoint, jwk, subject, now) {
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const payload = {
    aud: endpoint.origin,
    exp: Math.floor(now / 1e3) + 3600,
    sub: subject
  };
  const unsigned = [encode(encoder.encode('{"typ":"JWT","alg":"ES256"}')), encode(encoder.encode(JSON.stringify(payload)))].join(".");
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, encoder.encode(unsigned));
  const uncompressed = atob((jwk.x + "=").replace(/-/g, "+").replace(/_/g, "/")) + atob((jwk.y + "=").replace(/-/g, "+").replace(/_/g, "/"));
  const point = encode(Uint8Array.from("\x04" + uncompressed, (char) => char.charCodeAt(0)));
  return `vapid t=${unsigned}.${encode(new Uint8Array(signature))}, k=${point}`;
}
__name(authorization, "authorization");
async function api(request, env, p) {
  const origin = request.headers.get("Origin");
  if (origin !== env.APP_ORIGIN || new URL(request.url).pathname !== "/schedule") return new Response(null, { status: 404 });
  const headers = {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "PUT, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Cache-Control": "no-store",
    Vary: "Origin"
  };
  const reply = /* @__PURE__ */ __name((status) => new Response(null, { status, headers }), "reply");
  if (request.method === "OPTIONS") return reply(204);
  if (request.method !== "PUT") return reply(405);
  const token = request.headers.get("Authorization")?.slice(7) || "";
  if (!request.headers.get("Authorization")?.startsWith("Bearer ") || !deviceToken.test(token)) return reply(401);
  const reader = request.body?.getReader();
  if (!reader) return reply(400);
  const decoder = new TextDecoder();
  let body = "", bytes = 0;
  while (true) {
    const { value: value2, done } = await reader.read();
    if (done) break;
    bytes += value2.byteLength;
    if (bytes > 2048) {
      await reader.cancel();
      return reply(413);
    }
    body += decoder.decode(value2, { stream: true });
  }
  let value;
  try {
    value = JSON.parse(body + decoder.decode());
  } catch {
    return reply(400);
  }
  if (!value || typeof value.id !== "string" || !deviceId.test(value.id)) return reply(400);
  const {id, endpoint, due, enrollment, v, op, epoch, revision, previous} = value;
  const fields = names => Object.keys(value).every(k => names.includes(k));
  const hash = await digest(token);
  const db = env.NOTICE_DB;
  if(id!==p.id || v!==2)return reply(403);
  const pair=await approved(env,p);
  if(!pair || hash!==pair.token_hash || (op!=="state" && endpoint!==pair.endpoint))return reply(403);
  const state = () => db.prepare(
    "SELECT epoch,revision,op_hash,expired FROM device WHERE id=? AND token_hash=? AND endpoint=?"+gateExists(openGate)
  ).bind(id,hash,pair.endpoint,...p.args).first();
  const ok = data => Response.json(data,{headers});
  if (v === 2 && op === "state" && fields(["id","v","op"])) {
    const row = await state();
    return row ? ok(row) : reply(403);
  }
  if (!pushEndpoint(endpoint) || (due !== null && !Number.isSafeInteger(due))) return reply(400);
  const now = Date.now();
  const past = due !== null && due < now - 60000;
  const rotate = op === "rotate";
  const positive = n => Number.isSafeInteger(n) && n > 0;
  if (v !== 2 || !positive(epoch) || !positive(revision) ||
      !fields(["id","endpoint","due","v","op","epoch","revision","previous"]) ||
      (rotate ? revision !== 1 || !(previous === null || typeof previous === "string")
              : op !== "set" || previous !== undefined)) return reply(400);
  const mark = await digest(JSON.stringify([2,id,op,epoch,revision,previous ?? null,endpoint,due]));
  const ack = result => ok({result,epoch,revision,op_hash:mark});
  if (!past) {
    const guard = rotate ? "epoch=? AND op_hash IS ?" : "epoch=? AND revision<? AND expired=0";
    const written = await db.prepare(
      "UPDATE OR IGNORE device SET endpoint=?,due=?,next_try=?,touched=?,epoch=?,revision=?,op_hash=?,lease=NULL,expired=0 WHERE id=? AND token_hash=? AND "+guard+" AND endpoint=?"+gateExists(openGate)
    ).bind(endpoint,due,due,now,epoch,revision,mark,id,hash,rotate ? epoch-1 : epoch,rotate ? previous : revision,pair.endpoint,...p.args).run();
    if (written.meta.changes) return ack("applied");
  }
  const row = await state();
  if (!row) return reply(403);
  if (row.epoch === epoch && row.revision === revision && row.op_hash === mark) return ack("replay");
  return reply(past && epoch >= row.epoch && revision > row.revision ? 400 : 409);
}

// Compare both the logical operation and the particular delivery attempt.
const match = "id=? AND epoch=? AND revision=? AND op_hash IS ? AND endpoint=? AND due=? AND next_try=? AND lease IS ?";
async function sendDue(env,now,p,pair) {
  const db=env.NOTICE_DB;
  const due=await db.prepare("SELECT id,endpoint,due,next_try,epoch,revision,op_hash,lease FROM device WHERE id=? AND token_hash=? AND endpoint=? AND epoch>0 AND expired=0 AND next_try<=?"+gateExists(sendGate))
    .bind(p.id,pair.token_hash,pair.endpoint,now,...p.args).all();
  for (const row of due.results) {
    const key = [row.id,row.epoch,row.revision,row.op_hash,row.endpoint,row.due];
    const deadline = now + 15*60000, attempt = crypto.randomUUID();
    const claim = await db.prepare("UPDATE device SET next_try=?,lease=? WHERE "+match+" AND token_hash=?"+gateExists(sendGate))
      .bind(deadline,attempt,...key,row.next_try,row.lease,pair.token_hash,...p.args).run();
    if (!claim.meta.changes) continue;
    const owned = sql => db.prepare(sql+" WHERE "+match).bind(...key,deadline,attempt);
    const endpoint = pushEndpoint(row.endpoint);
    let status;
    try {
      if (!endpoint) throw Error("endpoint");
      // Charge attempts, not successes. No refund on failure or interruption.
      const permit=await db.prepare("UPDATE fp_gate SET used=used+1 WHERE "+sendGate+
        " AND EXISTS (SELECT 1 FROM device WHERE "+match+" AND token_hash=?)")
        .bind(...p.args,...key,deadline,attempt,pair.token_hash).run();
      if(permit.meta.changes!==1 || !policy(env))continue;
      if(!await db.prepare("SELECT 1 FROM device WHERE "+match+" AND token_hash=?"+
        gateExists(openGate+" AND delivery=1")).bind(...key,deadline,attempt,pair.token_hash,...p.args).first())continue;
      const response=await env.LAB_SINK.fetch("https://sink.invalid/attempt",{
        method:"POST",redirect:"error",signal:AbortSignal.timeout(6000)
      });
      status = response.status;
    } catch { continue; }
    if (status === 404 || status === 410) {
      await owned(row.epoch === 0 ? "DELETE FROM device" :
        "UPDATE device SET expired=1,due=NULL,next_try=NULL,lease=NULL").run();
    } else if (status >= 200 && status < 300) {
      await owned("UPDATE device SET due=NULL,next_try=NULL,lease=NULL").run();
    }
  }
}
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
export default {fetch:guarded,scheduled(_event,env,context){context.waitUntil(tick(env))}};

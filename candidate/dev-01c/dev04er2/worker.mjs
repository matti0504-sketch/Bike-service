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
async function api(request, env) {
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
  const state = () => db.prepare(
    "SELECT epoch,revision,op_hash,expired FROM device WHERE id=? AND token_hash=?"
  ).bind(id,hash).first();
  const ok = data => Response.json(data,{headers});
  if (v === 2 && op === "state" && fields(["id","v","op"])) {
    const row = await state();
    return row ? ok(row) : reply(403);
  }
  if (!pushEndpoint(endpoint) || (due !== null && !Number.isSafeInteger(due))) return reply(400);
  const now = Date.now();
  const past = due !== null && due < now - 60000;
  if (v === undefined) {
    if (past || !fields(["id","endpoint","due","enrollment"])) return reply(400);
    const mark = crypto.randomUUID();
    const updated = await db.prepare(
      "UPDATE OR IGNORE device SET endpoint=?,due=?,next_try=?,touched=?,op_hash=?,lease=NULL WHERE id=? AND token_hash=? AND epoch=0"
    ).bind(endpoint,due,due,now,mark,id,hash).run();
    if (updated.meta.changes) return reply(204);
    if (await state()) return reply(409);
    if (typeof enrollment !== "string" || !env.ENROLLMENT || await digest(enrollment) !== await digest(env.ENROLLMENT)) return reply(403);
    const inserted = await db.prepare(
      "INSERT OR IGNORE INTO device (id,token_hash,endpoint,due,next_try,touched,op_hash) SELECT ?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM device)<50"
    ).bind(id,hash,endpoint,due,due,now,mark).run();
    return reply(inserted.meta.changes ? 204 : 409);
  }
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
      "UPDATE OR IGNORE device SET endpoint=?,due=?,next_try=?,touched=?,epoch=?,revision=?,op_hash=?,lease=NULL,expired=0 WHERE id=? AND token_hash=? AND "+guard
    ).bind(endpoint,due,due,now,epoch,revision,mark,id,hash,rotate ? epoch-1 : epoch,rotate ? previous : revision).run();
    if (written.meta.changes) return ack("applied");
  }
  const row = await state();
  if (!row) return reply(403);
  if (row.epoch === epoch && row.revision === revision && row.op_hash === mark) return ack("replay");
  return reply(past && epoch >= row.epoch && revision > row.revision ? 400 : 409);
}

// Compare both the logical operation and the particular delivery attempt.
const match = "id=? AND epoch=? AND revision=? AND op_hash IS ? AND endpoint=? AND due=? AND next_try=? AND lease IS ?";
async function sendDue(env, now = Date.now(), send = fetch, sign = authorization) {
  const db = env.NOTICE_DB;
  await db.prepare("DELETE FROM device WHERE epoch=0 AND revision=0 AND lease IS NULL AND next_try IS NULL AND due IS NULL AND touched<?").bind(now-90*864e5).run();
  const due = await db.prepare("SELECT id,endpoint,due,next_try,epoch,revision,op_hash,lease FROM device WHERE next_try<=? AND expired=0 ORDER BY next_try LIMIT 10").bind(now).all();
  const jwk = JSON.parse(env.VAPID_JWK);
  for (const row of due.results) {
    const key = [row.id,row.epoch,row.revision,row.op_hash,row.endpoint,row.due];
    const deadline = now + 15*60000, attempt = crypto.randomUUID();
    const claim = await db.prepare("UPDATE device SET next_try=?,lease=? WHERE "+match)
      .bind(deadline,attempt,...key,row.next_try,row.lease).run();
    if (!claim.meta.changes) continue;
    const owned = sql => db.prepare(sql+" WHERE "+match).bind(...key,deadline,attempt);
    const endpoint = pushEndpoint(row.endpoint);
    let status;
    try {
      if (!endpoint) throw Error("endpoint");
      const auth = await sign(endpoint,jwk,env.VAPID_SUBJECT,now);
      if (!await owned("SELECT 1 FROM device").first()) continue;
      const response = await send(endpoint, {
        method:"POST",redirect:"error",signal:AbortSignal.timeout(6000),
        headers:{Authorization:auth,TTL:"3600",Urgency:"normal",Topic:"bikeservice-service"}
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
export {api,authorization,pushEndpoint,sendDue};
export default {fetch:api,scheduled(_event,env,context){context.waitUntil(sendDue(env))}};

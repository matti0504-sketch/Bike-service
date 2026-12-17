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
  const point = encode(Uint8Array.from("" + uncompressed, (char) => char.charCodeAt(0)));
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
  if (!value || !deviceId.test(value.id) || !pushEndpoint(value.endpoint)) return reply(400);
  const { id, endpoint, due, enrollment } = value;
  const now = Date.now();
  if (due !== null && (!Number.isSafeInteger(due) || due < now - 6e4)) return reply(400);
  const hash = await digest(token);
  const db = env.NOTICE_DB;
  const updated = await db.prepare(
    "UPDATE device SET endpoint = ?, due = ?, next_try = ?, touched = ? WHERE id = ? AND token_hash = ?"
  ).bind(endpoint, due, due, now, id, hash).run();
  if (updated.meta.changes) return reply(204);
  if (typeof enrollment !== "string" || !env.ENROLLMENT || await digest(enrollment) !== await digest(env.ENROLLMENT)) return reply(403);
  const inserted = await db.prepare(
    "INSERT OR IGNORE INTO device (id, token_hash, endpoint, due, next_try, touched) SELECT ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM device) < 50"
  ).bind(id, hash, endpoint, due, due, now).run();
  return reply(inserted.meta.changes ? 204 : 409);
}
__name(api, "api");
async function sendDue(env, now = Date.now(), send = fetch) {
  const db = env.NOTICE_DB;
  await db.prepare("DELETE FROM device WHERE due IS NULL AND touched < ?").bind(now - 90 * 864e5).run();
  const due = await db.prepare("SELECT id, endpoint, due, next_try FROM device WHERE next_try <= ? ORDER BY next_try LIMIT 10").bind(now).all();
  const jwk = JSON.parse(env.VAPID_JWK);
  for (const row of due.results) {
    const lease = now + 15 * 6e4;
    const claim = await db.prepare(
      "UPDATE device SET next_try = ? WHERE id = ? AND due = ? AND next_try = ?"
    ).bind(lease, row.id, row.due, row.next_try).run();
    if (!claim.meta.changes) continue;
    const endpoint = pushEndpoint(row.endpoint);
    let status;
    try {
      if (!endpoint) throw Error("endpoint");
      const response = await send(endpoint, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(6e3),
        headers: {
          Authorization: await authorization(endpoint, jwk, env.VAPID_SUBJECT, now),
          TTL: "3600",
          Urgency: "normal",
          Topic: "bikeservice-service"
        }
      });
      status = response.status;
      console.log("PUSH STATUS:", status);
    } catch (error) {
      console.error("PUSH ERROR:", error.name, error.message);
      continue;
    }
    if (status === 404 || status === 410) {
      await db.prepare("DELETE FROM device WHERE id = ? AND due = ? AND next_try = ?").bind(row.id, row.due, lease).run();
    } else if (status >= 200 && status < 300) {
      await db.prepare("UPDATE device SET due = NULL, next_try = NULL WHERE id = ? AND due = ? AND next_try = ?").bind(row.id, row.due, lease).run();
    }
  }
}
__name(sendDue, "sendDue");
var worker_default = {
  fetch: api,
  scheduled(_event, env, context) {
    context.waitUntil(sendDue(env));
  }
};
export {
  api,
  authorization,
  worker_default as default,
  pushEndpoint,
  sendDue
};
//# sourceMappingURL=worker.js.map

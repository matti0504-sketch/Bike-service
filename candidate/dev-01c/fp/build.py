"""Generate a local-only guarded derivative from the exact accepted R09."""
from pathlib import Path
from hashlib import sha256
from difflib import unified_diff
import sys
here=Path(__file__).resolve().parent
raw=(here/'../dev04er2/worker.mjs').read_bytes()
assert sha256(raw).hexdigest()=='dfa6225696f780c2ef4473ee9dd61f33d89b7764465f4b4d0d45bbad625337fe'
orig=s=raw.decode()
def change(old,new):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,new)
def section(a,b,body):
 i=s.index(a);j=s.index(b,i)
 change(s[i:j],body)
change('api(request, env)','api(request, env, p)')
change('  const state =', '''  if(id!==p.id || v!==2)return reply(403);
  const pair=await approved(env,p);
  if(!pair || hash!==pair.token_hash || (op!=="state" && endpoint!==pair.endpoint))return reply(403);
  const state =''')
change('token_hash=?"\n  ).bind(id,hash)', 'token_hash=? AND endpoint=?"+gateExists(openGate)\n  ).bind(id,hash,pair.endpoint,...p.args)')
section('  if (v === undefined)', '  const rotate', '')
change('AND "+guard','AND "+guard+" AND endpoint=?"+gateExists(openGate)')
change('previous : revision).run()', 'previous : revision,pair.endpoint,...p.args).run()')
section('async function sendDue(', '  for (const row', '''async function sendDue(env,now,p,pair) {
  const db=env.NOTICE_DB;
  const due=await db.prepare("SELECT id,endpoint,due,next_try,epoch,revision,op_hash,lease FROM device WHERE id=? AND token_hash=? AND endpoint=? AND epoch>0 AND expired=0 AND next_try<=?"+gateExists(sendGate))
    .bind(p.id,pair.token_hash,pair.endpoint,now,...p.args).all();
''')
change('WHERE "+match)\n      .bind(deadline,attempt,...key,row.next_try,row.lease)', 'WHERE "+match+" AND token_hash=?"+gateExists(sendGate))\n      .bind(deadline,attempt,...key,row.next_try,row.lease,pair.token_hash,...p.args)')
section('      const auth = await sign', '      status = response.status;', '''      // Charge attempts, not successes. No refund on failure or interruption.
      const permit=await db.prepare("UPDATE fp_gate SET used=used+1 WHERE "+sendGate+
        " AND EXISTS (SELECT 1 FROM device WHERE "+match+" AND token_hash=?)")
        .bind(...p.args,...key,deadline,attempt,pair.token_hash).run();
      if(permit.meta.changes!==1 || !policy(env))continue;
      if(!await db.prepare("SELECT 1 FROM device WHERE "+match+" AND token_hash=?"+
        gateExists(openGate+" AND delivery=1")).bind(...key,deadline,attempt,pair.token_hash,...p.args).first())continue;
      const response=await env.LAB_SINK.fetch("https://sink.invalid/attempt",{
        method:"POST",redirect:"error",signal:AbortSignal.timeout(6000)
      });
''')
change('export {api,authorization,pushEndpoint,sendDue};\nexport default {fetch:api,scheduled(_event,env,context){context.waitUntil(sendDue(env))}};',
       (here/'guard.js').read_text().rstrip()+'\nexport default {fetch:guarded,scheduled(_event,env,context){context.waitUntil(tick(env))}};')
dest=Path(sys.argv[1])
dest.mkdir(exist_ok=True,parents=True)
(dest/'worker-lab.mjs').write_bytes(s.encode())
(dest/'worker.diff').write_text(''.join(unified_diff(orig.splitlines(True),s.splitlines(True),'dev04er2/worker.mjs','fp/worker-lab.mjs',n=0)))
print('ADR004',len(s.encode()),sha256(s.encode()).hexdigest())

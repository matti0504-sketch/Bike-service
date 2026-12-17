(() => {
  const settings = () => window.bsPushConfig || {};
  let registration;

  async function send(command) {
    if (window.bsRollbackBlocked?.())return false;
    if (!navigator.serviceWorker || !window.isSecureContext) return null;
    registration ||= navigator.serviceWorker.register('./service-notice-worker.js', {scope: './'})
      .then(() => navigator.serviceWorker.ready)
      .catch(error => { registration = null; throw error; });
    const worker = (await registration).active;
    if(window.bsRollbackBlocked?.())return false;
    return request(worker,command);
  }

  function request(worker,command) {
    const channel = new MessageChannel();
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        channel.port1.close();
        reject(Error('worker'));
      }, 12000);
      channel.port1.onmessage = ({data}) => {
        clearTimeout(timeout);
        channel.port1.close();
        if (data?.ok) resolve(data.value);
        else reject(Error('worker'));
      };
      worker.postMessage(command, [channel.port2]);
    });
  }

  // The offline build does not register workers. Its foreground remains usable.
  function local(snapshot,now) {
    // Called while holding the profile's W2 lock.
    const seq='bs_notice_sequence_v2:'+snapshot.profile;
    snapshot.sequence=Number(localStorage.getItem(seq)??0)+1;
    localStorage.setItem(seq,String(snapshot.sequence));
    const key='bs_local_phase_v2:'+snapshot.profile;
    const history=JSON.parse(localStorage.getItem(key)||'null');
    const seen=history?.seen??{};
    const seed=!history || history.generation!==snapshot.generation;
    const fresh=[];
    for(const item of snapshot.items) {
      const phase=window.bsReminderPlan.current(item,now);
      if(!phase || phase<=(seen[item.cycle]??0))continue;
      if(!seed && !item.allowed[phase-1])continue;
      seen[item.cycle]=phase;
      if(!seed)fresh.push({cycle:item.cycle,phase});
    }
    localStorage.setItem(key,JSON.stringify({generation:snapshot.generation,seen}));
    return fresh;
  }

  let binding;
  function held(){
    const uid=window.bsProfiles?.uid;
    return localStorage.getItem('bikeservice_recovery_hold:'+(uid?'uid:'+uid:'guest'))!==null;
  }
  async function bound(type,fields={}) {
    const b=binding;
    if(!b || !b.live() || held() || b.worker!==navigator.serviceWorker.controller ||
       b.worker!==b.reg.active || window.bsRollbackBlocked?.() || !settings().localSchedule ||
       b.url!==settings().url || !settings().publicKey)return false;
    return request(b.worker,{type,...fields,...b.identity});
  }
  async function core(snapshot,live,background) {
    binding=null;
    const reg=await navigator.serviceWorker.getRegistration('./');
    const worker=reg?.active;
    if(!worker || !live())return false;
    const version=await request(worker,{type:'notice-version'});
    if(window.bsRollbackBlocked?.() || !live() || worker!==reg.active)return false;
    if(version!=='139.1-CR4A/2/1') {
      // Only a legacy-compatible disable can reach the old worker.
      await request(worker,{type:'update',snapshot:{epoch:snapshot.epoch,profile:snapshot.profile,
        enabled:false,background:false,items:[]}});
      return false;
    }
    const config=settings();
    let handoff;
    if(config.localSchedule===true && config.publicKey && config.url &&
       typeof background==='boolean' && location.hostname==='127.0.0.1' &&
       worker===navigator.serviceWorker.controller &&
       await request(worker,{type:'notice-schedule-version'})===1){
      if(!live() || worker!==reg.active || worker!==navigator.serviceWorker.controller ||
         window.bsRollbackBlocked?.())return false;
      handoff={version:1,url:config.url,hold:held(),background};
      const {epoch,sequence,generation,profile}=snapshot;
      if(!handoff.hold)binding={worker,reg,live,url:config.url,identity:{epoch,sequence,generation,profile}};
    }
    const accepted=await request(worker,{type:'notice-local',snapshot,handoff});
    return background===undefined || handoff ? accepted : false;
  }
  window.bsServiceNotices = Object.freeze({
    core,local,
    retry:()=>bound('notice-retry'),
    pairCore:code=>bound('pair',{code,config:settings()}),
    update: snapshot => send({type: 'update', snapshot}),
    pair: (profile, code) => send({type: 'pair', profile, code, config: settings()}),
    // Reading a ticket must not try to register a worker under worker-src 'none'.
    async target(ticket) {
      const sw=navigator.serviceWorker;
      const worker=sw?.controller;
      if (!worker || window.bsRollbackBlocked?.() ||
          worker.scriptURL!==new URL('./service-notice-worker.js',location.href).href) return null;
      const reg=await sw.getRegistration('./');
      const live=()=>reg?.active===worker && sw.controller===worker && !window.bsRollbackBlocked?.();
      if (!live() || await request(worker,{type:'notice-version'})!=='139.1-CR4A/2/1' || !live()) return null;
      const result=await request(worker,{type:'target',ticket});
      return live()?result:null;
    }
  });
})();

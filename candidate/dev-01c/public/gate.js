const sw=navigator.serviceWorker, back=location.pathname==='/return.html';
const statusRB=document.querySelector('output'), button=document.querySelector('button');
const profileOK=()=>{
  const id=JSON.parse(localStorage.bs_service_notice_identity_v1||'null');
  requireRB(!id?.profile || id.profile==='guest');
};
async function waitFor(get) {
  for(let i=0;i<200;i++){
    if(get())return;
    await new Promise(r=>setTimeout(r,50));
  }
  throw Error('timeout');
}
async function backup() {
  profileOK();
  const db=await database('bikeservice_cr_w2:guest');
  try {
    const records=await new Promise((resolve,reject)=>{
      const tx=db.transaction('local'), s=tx.objectStore('local');
      const keys=s.getAllKeys(), values=s.getAll();
      tx.oncomplete=()=>resolve(Object.fromEntries(keys.result.map((k,i)=>[k,values.result[i]])));
      tx.onabort=()=>reject(tx.error);
    });
    const keys=['bikeservice_public_v1','bikeservice_regional_v1','bikeservice_language_v1',
      'bikeservice_notice_preferences','bikeservice_service_notice_options_v1:guest'];
    const w1=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]));
    const h=records.head?.payload;
    requireRB(!records.pending && h?.schema===2 && h.profileId==='guest' &&
      h.w1.data===w1.bikeservice_public_v1 && !h.w1.syncEnabled &&
      records.head.sha256===await digestRB(h));
    const copy={w1,records}, key=crypto.randomUUID();
    await record(key,copy,true);
    const hash=await digestRB(copy);
    requireRB(hash===await digestRB(await record(key)) && keys.every(k=>w1[k]===localStorage.getItem(k)));
    return {key,hash};
  } finally { db.close(); }
}
async function transition() {
  requireRB(location.hostname==='127.0.0.1' && sw);
  const reg=await sw.getRegistration();
  let state=await record('current');
  if(back){
    if(state){
      localStorage[lockKey]='return';
      await record('current',{epoch:state.epoch,backup:state.backup,mode:'closed'});
    }
    const r=await sw.register('/service-notice-worker.js',{updateViaCache:'none'});
    await waitFor(()=>r.active?.state==='activated' && !r.waiting && !r.installing && r.active===sw.controller);
    const worker=await controlled(CR);
    requireRB(await ask(worker,'rb-resume'));
    localStorage.removeItem(lockKey);
    statusRB.value='CR ready';
    return;
  }
  profileOK();
  if(!state || state.mode==='closed'){
    requireRB(!localStorage[lockKey]);
    const a=await controlled(CR);
    localStorage['bikeservice_recovery_hold:guest']='1';
    requireRB(await ask(a,'rb-stop'));
    localStorage[lockKey]='preparing';
    state={epoch:state?.epoch||0,backup:await backup(),mode:'prepared'};
    await record('current',state);
  }
  requireRB(localStorage[lockKey] && localStorage['bikeservice_recovery_hold:guest']==='1');
  requireRB(state.backup.hash===await digestRB(await record(state.backup.key)));
  const grant=crypto.randomUUID();
  localStorage[lockKey]=crypto.randomUUID();
  sessionStorage.rbContext=localStorage[lockKey];
  const next={mode:'prepared',epoch:state.epoch+1,backup:state.backup};
  await record('current',next);
  const r=reg?.waiting?reg:await sw.register('/rb-worker.js',{updateViaCache:'none'});
  await waitFor(()=>!r.installing && (r.waiting?.state==='installed'||r.active?.state==='activated'));
  if(r.waiting){
    requireRB(await ask(r.waiting,'notice-version')===RB);
    if(button.dataset.step!=='activate'){
      button.dataset.step='activate';
      button.textContent='Aktywuj 138.0-RB1';
      statusRB.value='waiting';
      return;
    }
    requireRB(await ask(r.waiting,'rb-activate'));
  }
  await waitFor(()=>r.active===sw.controller && r.active?.state==='activated' && !r.waiting);
  await controlled(RB);
  profileOK();
  await record('current',{...next,mode:'grant',grant});
  sessionStorage[lockKey]=grant;
  location.replace('/rollback.html');
}
button.onclick=async()=>{
  button.disabled=true;
  try {await serialRB(transition);}
  catch {statusRB.value='STOP • Zweryfikuj profil, kopię i wersję odbiorcy. Wróć przez /return.html.';}
  finally {button.disabled=false;}
};

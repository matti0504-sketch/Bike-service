let rbActive=false, rbContext, rbController, rbGarage, rbEpoch, rbRevision=0;
function freezeRB(){
  rbActive=false;
  document.body.inert=true;
  document.body.dataset.rb='blocked';
  document.title='STOP • ADR-002';
}
function liveRB(){
  requireRB(rbActive && localStorage[lockKey]===rbContext && navigator.serviceWorker.controller===rbController &&
    localStorage.bikeservice_public_v1===rbGarage && localStorage['bikeservice_recovery_hold:guest']==='1');
}
async function publishRB(){
  liveRB();
  const worker=await controlled(RB);
  liveRB();
  requireRB(await ask(worker,'rb-w1',{engine:RB,schema:1,profile:'guest',epoch:rbEpoch,
    revision:++rbRevision,enabled:false,background:false,items:[]}));
  liveRB();
  document.body.dataset.receipt=rbRevision;
}
function saveRB(value){
  liveRB();
  localStorage.bikeservice_public_v1=value;
  rbGarage=value;
  publishRB().catch(freezeRB);
}
async function bootRB(){
  freezeRB();
  const rbGrant=sessionStorage[lockKey];
  rbContext=sessionStorage.rbContext;
  sessionStorage.removeItem("rbContext");
  sessionStorage.removeItem(lockKey);
  requireRB(rbGrant && rbContext && localStorage[lockKey]===rbContext);
  rbController=await controlled(RB);
  rbEpoch=await ask(rbController,'rb-bind',{grant:rbGrant});
  requireRB(Number.isSafeInteger(rbEpoch) && rbEpoch>0);
  rbGarage=localStorage.bikeservice_public_v1;
  rbActive=true;
  await publishRB();
  for(const node of document.querySelectorAll('script[data-original]')){
    const script=document.createElement('script');
    script.textContent=node.textContent;
    node.replaceWith(script);
  }
  liveRB();
  document.dispatchEvent(new Event('DOMContentLoaded'));
  document.title='138.0-RB1 • pochodna';
  document.body.inert=false;
  document.body.dataset.rb='live';
}
addEventListener('storage',e=>{
  if([null,lockKey,'bikeservice_public_v1','bikeservice_recovery_hold:guest','bs_service_notice_identity_v1'].includes(e.key))freezeRB();
});
addEventListener('pagehide',freezeRB);
navigator.serviceWorker.addEventListener('controllerchange',freezeRB);
bootRB().catch(freezeRB);

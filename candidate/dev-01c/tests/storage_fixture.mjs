// Fabricated 138.0 profile; no account or push credentials.
export const zone='Europe/Warsaw';
export const garageKey='bikeservice_public_v1';
export const regional='bikeservice_regional_v1';
export const language='bikeservice_language_v1';
export const notices='bikeservice_notice_preferences';
export const profileKey=uid=>'bikeservice_profile_v2:'+uid;
export const optionsKey=uid=>'bikeservice_service_notice_options_v1:'+(uid??'guest');
export function fixture() {
  const bike=(id,currency)=>({
    id,name:'Fixture '+id,type:'XC Hardtail',electric:id==='b',hours:110,km:1050,
    photo:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aJZYAAAAASUVORK5CYII=',
    equipment:{fork:{type:'air',model:'test'}},
    services:[{id:'fork',name:'Fork',hours:50,annual:true,lastDate:'2025-03-10',lastHours:100,lastEventId:'s-20',source:'Producent'},
      {id:'custom',name:'User',days:30,customUnit:'days',customInterval:30,source:'Własny',lastDate:'2025-03-10',lastHours:100}],
    history:[{id:'r-30',kind:'ride',date:'2025-03-12',title:'Trail',h:10,km:50},
      {id:'s-20',kind:'service',date:'2025-03-10',title:'Fork',serviceId:'fork',atHours:100,partsCost:9,currency},
      {id:'c-10',kind:'cost',date:'2025-03-01',title:'Parts',amount:3,currency}]
  });
  const garage={activeBike:'a',bikes:{a:bike('a','PLN'),b:bike('b','EUR')}};
  const prefs={[language]:'pl',[regional]:JSON.stringify({currency:'PLN',distance:'km'}),
    [notices]:JSON.stringify({warn:true,danger:true})};
  const distance={};
  for (const id of ['a','b']) distance[JSON.stringify([id,'fork'])]={
    interval:100,start:1010,cycle:id==='a'?JSON.stringify(['2025-03-10',100,'s-20']):'other',id:'n-'+id};
  return {data:JSON.stringify(garage),prefs,distance,lead:{},syncEnabled:false};
}
export function seed(uid) {
  const {data,prefs,distance}=fixture();
  if (uid===null) {
    localStorage.setItem(garageKey,data);
    for (const [k,v] of Object.entries(prefs)) localStorage.setItem(k,v);
  } else localStorage.setItem(profileKey(uid),JSON.stringify({data,prefs,sync:{enabled:false,base:{}}}));
  localStorage.setItem(optionsKey(uid),JSON.stringify({distance,background:true}));
}
export const migration={id:'migration',timeZone:zone,confirmed:true};
export function change(id='s-40',amount='22.50') {
  return {kind:'history',bikeId:'a',expected:0,event:{kind:'service',id,date:'2025-04-01',order:40,
    sources:{h:'manual',km:'manual'},counters:{h:'1100',km:'1050000000'},method:'Samodzielnie',
    cost:{currency:'EUR',amount},
    scopes:[{planId:'fork',scopeId:'fork',actionId:'fork',planRevision:1,confirmed:true}]}};
}
export const request=(id,change,expectedRevision=1,profileId='guest')=>({profileId,id,expectedRevision,change});

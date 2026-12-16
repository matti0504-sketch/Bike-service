import test from 'node:test'
import assert from 'node:assert/strict'
import {adaptLegacyService} from '../public/service-core/legacy-138.mjs'
import {evaluate} from '../public/service-core/evaluate.mjs'
import {sourceClass,previewInterval,formatAssessment} from '../public/service-core/local.mjs'
import {evidenceFor,provenGuide,provenInterval} from '../public/service-core/evidence.mjs'
import {dayIndex,firstCivilInstant,localDay,optionalDistanceTicks,formatDistance} from '../public/service-core/units-calendar.mjs'
import '../public/reminder-plan.js'
const timeZone='Europe/Warsaw', at=Date.parse('2026-03-29T12:00Z')
const bike={id:'a',hours:50,km:1000,equipment:{fork:{model:'Demo X',modelCode:'X',year:2023,market:'EU',spring:'air',generation:2}}}
const s={id:'cfg-fork-small',hours:50,lastDate:'2026-03-28',lastHours:0,lastEventId:'event',source:'Producent'}
const adapt=(b=bike,svc=s,distance)=>adaptLegacyService(b,svc,{timeZone,distance})
const run=(a,t=at)=>evaluate(a.plan,a.anchors,a.reading,t)
const daily=adapt(bike,{...s,hours:null,days:1})
test('D04 local date phase boundaries',()=>{
 for(const [date,len] of [['2026-03-29',23],['2026-10-25',25]]){
  const i=dayIndex(date), t=firstCivilInstant(i,timeZone),end=firstCivilInstant(i+1,timeZone)
  assert.equal(end-t,len*3600000)
  const a=adapt(bike,{...s,hours:null,days:1,lastDate:date.slice(0,8)+(Number(date.slice(8))-1)})
  assert.equal(run(a,t-1).nextCalendarBoundary,t)
  assert.equal(run(a,t).status,2)
  assert.equal(run(a,end).status,3)
 }
})
test('D05 independent device zone',()=>{
 const old=process.env.TZ
 try{process.env.TZ=timeZone;const a=run(daily,at-13*3600000)
 process.env.TZ='America/Los_Angeles';assert.deepEqual(run(daily,at-13*3600000),a)}
 finally{if(old)process.env.TZ=old;else delete process.env.TZ}
})
test('D06 Apia / Sao Paulo',()=>{
 for(const [d,z,t] of [['2011-12-30','Pacific/Apia','2011-12-30T10:00Z'],['2018-11-04','America/Sao_Paulo','2018-11-04T03:00Z']]){
  const i=dayIndex(d),start=firstCivilInstant(i,z)
  assert.equal(start,Date.parse(t));assert.ok(localDay(start-1,z)<i && localDay(start,z)>=i)
 }
})
function pair(mode,h,km){
 const a=adapt({...bike,hours:h,km},s,{interval:100,start:900,cycle:JSON.stringify([s.lastDate,0,'event'])})
 a.plan.mode=mode
 return run(a)
}
test('E06 minimum ALL, UI formatter',()=>{
 for(const [h,status] of [[50,2],[51,3]]){
  const a=pair('ALL',h,1001)
  assert.equal(a.status,status);assert.deepEqual(a.progress,a.conditions[0].progress)
  const id=x=>x
  assert.equal(formatAssessment(a,{text:id,translate:id,unit:id,date:id,distanceUnit:'km',region:'pl'}).level,status===2?'due':'danger')
 }
})
test('E07 incomplete ANY',()=>{
 const a=pair('ANY',50,null)
 assert.equal(a.status,2);assert.equal(a.exact,false);assert.equal(pair('ANY',1,null).status,null)
})
test('E08 incomplete ALL',()=>{
 const a=pair('ALL',1,null)
 assert.equal(a.status,0);assert.equal(a.complete,false);assert.equal(pair('ALL',50,null).status,null)
})
test('E09 invalid and unknown',()=>{
 for(const conditions of [[],[...adapt().plan.conditions,...adapt().plan.conditions]]){
  const a=adapt();a.plan.conditions=conditions;const r=run(a)
  assert.equal(r.valid,false);assert.equal(r.nextCalendarBoundary,null);assert.equal(r.status,null)
 }
 for(const a of [adapt(bike,{...s,lastHours:51}),adapt(bike,{id:'s',days:1})])assert.equal(run(a).status,null)
})
test('U01 U03 distance and limits',()=>{
 const a=adapt(),before=JSON.stringify(a),v=optionalDistanceTicks('10','mi')
 assert.equal(v,'16093440');assert.equal(formatDistance(v,'km'),'16.09344');assert.equal(formatDistance(v,'mi'),'10')
 for(const val of ['0.000001','100000']) assert.ok(optionalDistanceTicks(val))
 for(const amount of ['100000.000001','-1','NaN','Infinity','1x']){
  assert.throws(()=>optionalDistanceTicks(amount))
  assert.ok(previewInterval(a,{unit:'km',distanceUnit:'km',amount,kind:'replace',mode:'ANY'},at).error)
 }
 assert.equal(JSON.stringify(a),before)
})
test('U04 W1 roundtrip, W2 micro-km difference',()=>{
 const b=JSON.parse(JSON.stringify({...bike,km:1e12}))
 const a=adapt(b,s,{interval:1,start:1e12-1,cycle:JSON.stringify([s.lastDate,0,'event'])})
 a.anchors['distance-start'].counters.km='999999999999999999'
 assert.equal(run(JSON.parse(JSON.stringify(a))).conditions.at(-1).progress.numerator,'1')
 assert.equal(JSON.parse(JSON.stringify(b)).km,1e12)
})
const proof={approved:true,documentId:'demo',revision:'1',section:'test',url:'https://example.org/'}
const entry={part:'fork',serviceId:s.id,variant:{...bike.equipment.fork,id:'x',code:'X'},interval:{...proof,conditions:adapt().plan.conditions}}
const cls=(b,cat,svc=s)=>{const a=adapt(b,svc);return sourceClass(evidenceFor(b,svc.id,cat),a,run(a))}
test('Z01 Z03 Z06 exact synthetic proof and missing materials',()=>{
 assert.equal(cls(bike,[entry]),'verified')
 for(const change of [{year:undefined},{generation:1},{market:'US'},{spring:'coil'}])
  assert.equal(cls({...bike,equipment:{fork:{...bike.equipment.fork,...change}}},[entry]),'estimate')
 assert.equal(provenGuide(entry,'pl'),null);assert.equal(provenInterval(entry,[{unit:'h',interval:'501'}],'ANY'),null)
})
test('Z02 Z04 Z07 Z09 no self certification, withdrawal retains anchor',()=>{
 const fake={...s,approved:true,evidenceRef:'demo',manual:proof.url}
 const b={...bike,equipment:{fork:{model:'SR Suntour UNKNOWN 2026'}}}
 assert.equal(cls(b,[entry],fake),'estimate')
 const a=adapt(bike,fake)
 assert.equal(a.plan.approved,undefined);assert.equal(a.legacy.originalSource,'Producent')
 const orig=JSON.stringify(a)
 for(const cat of [[entry],[],[entry,entry]])assert.equal(sourceClass(evidenceFor(bike,s.id,cat),a,run(a)),cat.length===1?'verified':'estimate')
 assert.equal(a.anchors['service-baseline'].eventId,'event');assert.equal(JSON.stringify(a),orig)
})
test('P02 legacy channel lead vs visible 10 days',()=>{
 const svc={days:67,lastDate:'2026-01-01'}
 const a=adapt(bike,{...svc,id:'s'});const due=firstCivilInstant(dayIndex(svc.lastDate)+67,timeZone)
 assert.equal(run(a,due-864000001).status,0);assert.equal(run(a,due-864000000).status,1)
 for(const lead of [5,12]){
  const item=bsReminderPlan.thresholds(bike,svc,null,{days:lead})
  const [warn,due]=item.dates[0]
  console.log('P02 legacy lead days',lead,(due-warn)/86400000)
  assert.equal(bsReminderPlan.next([{...item,allowed:[false,false,false]}],warn-1),null)
  assert.equal((due-warn)/86400000,Math.min(10,lead))
 }
})
import {validateImport} from '../public/service-core/migration-local.mjs'
import {fixture} from './storage_fixture.mjs'
test('Z04 imported grant rejected, labels alone cannot prove origin',()=>{
 const g=JSON.parse(fixture().data)
 const service=g.bikes.a.services[0]
 Object.assign(service,{source:'Producent',manual:proof.url,evidenceRef:'demo'})
 validateImport(g)
 assert.equal(cls(g.bikes.a,[],service),'estimate')
 for(const flag of ['approved','verified','trusted']){
  service[flag]=true
  assert.throws(()=>validateImport(g),/unsafeField/)
  delete service[flag]
 }
})
test('P03 ALL date alone then ride, engine only',()=>{
 const a=adapt({...bike,hours:40},{...s,lastDate:'2025-03-29',annual:true})
 a.plan.mode='ALL'
 assert.equal(run(a).status,0)
 a.reading.counters.h='500'
 assert.equal(run(a).status,2)
})

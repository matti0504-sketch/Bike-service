import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {input} from '../dev04er2/before.mjs';
import {migrate} from '../dev04er2/migrate.mjs';
export const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const load=createRequire(resolve(process.env.FP_LAB||'.','package.json'));
export const {Miniflare,convertV4MiniflareOptions}=load('miniflare');
const v=load('miniflare/package.json').version,w=load('workerd/package.json').version;
if(v!=='5.20261210.1'||w!=='1.20261210.1')throw Error('wrong runtime');
export function make(script,outboundService=()=>new Response(null,{status:503}),bindings={},serviceBindings={}){
 const opts=convertV4MiniflareOptions({host:'127.0.0.1',port:0,workers:[{name:'lab',modules:true,script,
 compatibilityDate:'2026-03-01',compatibilityFlags:['fetch_redirect_error'],
 d1Databases:['NOTICE_DB'],bindings,serviceBindings,outboundService}]});
 if(opts.workers[0].dev.outboundService.type!=='fetcher')throw Error('egress');
 return new Miniflare(opts);
}
export async function setup(mf){
 const db=await mf.getD1Database('NOTICE_DB');
 await db.exec(input.trim());await migrate(db);return db;
}

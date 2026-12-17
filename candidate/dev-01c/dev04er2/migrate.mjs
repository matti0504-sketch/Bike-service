// Laboratory D1 binding only. The batch is the unit of migration.
import {readFileSync} from 'node:fs';
export const changes=readFileSync(new URL('migration.sql',import.meta.url),'utf8').trim().split('\n');
export async function migrate(db){
 const rows=async sql=>(await db.prepare(sql).all()).results;
 const columns=(await rows('PRAGMA table_info(device)')).map(r=>[r.name,r.type,r.notnull,r.pk,r.dflt_value].join(':')).join(',');
 const base='id:TEXT:0:1:,token_hash:TEXT:1:0:,endpoint:TEXT:1:0:,due:INTEGER:0:0:,next_try:INTEGER:0:0:,touched:INTEGER:1:0:';
 const target=base+',epoch:INTEGER:1:0:0,revision:INTEGER:1:0:0,op_hash:TEXT:0:0:,lease:TEXT:0:0:,expired:INTEGER:1:0:0';
 const indexes=await rows('PRAGMA index_list(device)');
 const expected={device_next:'next_try',device_touched:'touched',sqlite_autoindex_device_1:'id',sqlite_autoindex_device_2:'endpoint'};
 if(indexes.length!==4 || (await rows("SELECT name FROM sqlite_master WHERE type='trigger' AND tbl_name='device'")).length)throw Error('schema');
 for(const i of indexes){
   if(!Object.hasOwn(expected,i.name)||i.partial||i.unique!==Number(i.name.startsWith('sqlite_'))||
     (await rows('PRAGMA index_info('+i.name+')')).map(x=>x.name).join()!==expected[i.name])throw Error('index');
 }
 if(columns===target)return false;
 if(columns!==base)throw Error('schema');
 await db.batch(changes.map(sql=>db.prepare(sql)));
 return true;
}

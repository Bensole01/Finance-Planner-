import { db } from '../db/database';
import { getSupabaseClient } from './supabaseClient';

export function resolveLastWriteWins<T extends {updatedAt?:string;updated_at?:string;deletedAt?:string|null;deleted_at?:string|null}>(local:T,remote:T):T {
 const localUpdated=new Date(local.updatedAt??local.updated_at??0).getTime();
 const remoteUpdated=new Date(remote.updatedAt??remote.updated_at??0).getTime();
 return remoteUpdated>=localUpdated?remote:local;
}

const tables:Record<string,string>={workspace:'workspaces',account:'accounts',income_source:'income_sources',bill:'bills',budget_category:'budget_categories',goal:'goals',debt:'debts',transaction:'transactions',data_bundle:'data_bundles',spending_pattern_profile:'spending_pattern_profiles',pattern_memory_note:'pattern_memory_notes',settings:'settings_synced'};
let lastSyncedCursor=0;
export function sortOutboxItems<T extends {clientUpdatedAt:string}>(items:T[]):T[] {
 return [...items].sort((a,b)=>new Date(a.clientUpdatedAt).getTime()-new Date(b.clientUpdatedAt).getTime());
}
export async function flushOutbox(){
 const client=getSupabaseClient();if(!client)return {flushed:0,status:'offline' as const};
 const {data:{session}}=await client.auth.getSession();if(!session)return {flushed:0,status:'offline' as const};
 const queue=await db.sync_queue.orderBy('clientUpdatedAt').toArray();
 for(const item of queue){
  const table=tables[item.entityType];if(!table)continue;
  const payload=toSnakePayload(item.payload);
  if(item.operation==='soft_delete'){await client.from(table).update({deleted_at:payload.deleted_at,updated_at:payload.updated_at,user_id:session.user.id}).eq('id',item.entityId);}
  else{await client.from(table).upsert({...payload,id:item.entityId,user_id:session.user.id},{onConflict:'id'});}
  await db.sync_queue.delete(item.id);
 }
 for(const [entity,table] of Object.entries(tables)){if(entity==='settings')continue;const {data,error}=await client.from(table).select('*').gt('updated_at',new Date(lastSyncedCursor).toISOString());if(error)throw error;if(data)await mergePulledRows(entity,table,data)}
 lastSyncedCursor=Date.now();
 return {flushed:queue.length,status:'synced' as const};
}
function toSnakePayload(payload:Record<string,unknown>){
 const out:Record<string,unknown>={};
 for(const [key,value] of Object.entries(payload))out[key.replace(/[A-Z]/g,m=>`_${m.toLowerCase()}`)]=value;
 return out;
}
async function mergePulledRows(entity:string,table:string,rows:Record<string,unknown>[]){
 const localTable=(db as unknown as Record<string,{get(id:string):Promise<Record<string,unknown>|undefined>;put(v:Record<string,unknown>):Promise<unknown>}>)[table];
 if(!localTable)return;
 for(const row of rows){
  const id=String(row.id);const remoteUpdated=String(row.updated_at??'');
  const local=await localTable.get(id);
  const localUpdated=String(local?.updatedAt??local?.updated_at??'');
  if(!local||remoteUpdated>=localUpdated){await localTable.put(fromSnakePayload(row));}
 }
 void entity;
}
function fromSnakePayload(payload:Record<string,unknown>) {
 const out:Record<string,unknown>={};
 for(const [key,value] of Object.entries(payload))out[key.replace(/_([a-z])/g,(_,letter:string)=>letter.toUpperCase())]=value;
 return out;
}
export function startSyncTriggers(){
 const trigger=()=>{void flushOutbox().catch(()=>undefined)};
 window.addEventListener('online',trigger);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')trigger()});
 return ()=>{window.removeEventListener('online',trigger)};
}

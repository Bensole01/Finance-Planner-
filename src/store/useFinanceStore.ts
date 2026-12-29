import { create } from 'zustand';
import { db, initializeDatabase } from '../db/database';
import type { Account,AppSettings,Bill,BudgetCategory,Debt,Goal,IncomeSource,Transaction,Workspace,PatternMemoryNote,SpendingPatternProfile,DataBundle,SyncQueueItem } from '../types/finance';
import { applyTransactionToAccounts,revertTransactionFromAccounts } from '../lib/financeEngine';

interface FinanceState {
  hydrated:boolean; workspaces:Workspace[]; accounts:Account[]; incomeSources:IncomeSource[]; bills:Bill[];
  budgetCategories:BudgetCategory[]; goals:Goal[]; debts:Debt[]; transactions:Transaction[]; dataBundles:DataBundle[];
  patternProfiles:SpendingPatternProfile[]; patternNotes:PatternMemoryNote[]; settings:AppSettings;
  enqueue:(entityType:SyncQueueItem['entityType'],entityId:string,operation:SyncQueueItem['operation'],payload:Record<string,unknown>)=>Promise<void>;
  hydrate:()=>Promise<void>; saveSettings:(settings:Partial<AppSettings>)=>Promise<void>;
  putAccount:(account:Account)=>Promise<void>; deleteAccount:(id:string)=>Promise<void>;
  addTransaction:(tx:Transaction)=>Promise<void>; revertTransaction:(tx:Transaction)=>Promise<void>;
  activatePlan:(payload:{accounts:Account[];bills:Bill[];budgetCategories:BudgetCategory[];goals:Goal[];incomeSources:IncomeSource[];transactions:Transaction[];settings:Partial<AppSettings>})=>Promise<void>;
}

export const useFinanceStore=create<FinanceState>((set,get)=>({
  hydrated:false,workspaces:[],accounts:[],incomeSources:[],bills:[],budgetCategories:[],goals:[],debts:[],
  transactions:[],dataBundles:[],patternProfiles:[],patternNotes:[],
  settings:{timezone:'Africa/Lagos',currency:'NGN',activeWorkspace:'personal',includeArchivedWorkspaces:false,onboardingState:'not_started',onboardingStep:1,emergencyFundBuffer:0,storeReceiptImages:true,enableLocalOcr:false,selectedModel:'openrouter/free',inflationBenchmarkRate:.1392,enableCloudSync:false,syncReceiptsToCloud:false},
  enqueue:async(entityType,entityId,operation,payload)=>{
    await db.sync_queue.put({id:crypto.randomUUID(),entityType,entityId,operation,payload,clientUpdatedAt:new Date().toISOString(),retryCount:0});
  },
  hydrate:async()=>{
    await initializeDatabase();
    const [workspaces,accounts,incomeSources,bills,budgetCategories,goals,debtRows,transactions,dataBundles,patternProfiles,patternNotes,settingRows]=await Promise.all([
      db.workspaces.toArray(),db.accounts.toArray(),db.income_sources.toArray(),db.bills.toArray(),db.budget_categories.toArray(),db.goals.toArray(),db.debts.toArray(),db.transactions.toArray(),db.data_bundles.toArray(),db.spending_pattern_profiles.toArray(),db.pattern_memory_notes.toArray(),db.settings.toArray()]);
    const settings={...get().settings,...settingRows[0]} as AppSettings;
    set({hydrated:true,workspaces,accounts,incomeSources,bills,budgetCategories,goals,debts:debtRows,transactions,dataBundles,patternProfiles,patternNotes,settings});
  },
  saveSettings:async(partial)=>{
    const settings={...get().settings,...partial};
    await db.settings.put({id:'app',...settings});
    set({settings});
  },
  putAccount:async(account)=>{
    await db.transaction('rw',db.accounts,db.sync_queue,async()=>{
      await db.accounts.put(account);
      await db.sync_queue.put({id:crypto.randomUUID(),entityType:'account',entityId:account.id,operation:'upsert',payload:{...account},clientUpdatedAt:new Date().toISOString(),retryCount:0});
    });
    set({accounts:[...get().accounts.filter(a=>a.id!==account.id),account]});
  },
  deleteAccount:async(id)=>{
    await db.transaction('rw',db.accounts,db.sync_queue,async()=>{
      const account=await db.accounts.get(id);if(!account)return;
      const tombstone={...account,deletedAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
      await db.accounts.put(tombstone);
      await db.sync_queue.put({id:crypto.randomUUID(),entityType:'account',entityId:id,operation:'soft_delete',payload:{deleted_at:tombstone.deletedAt,updated_at:tombstone.updatedAt},clientUpdatedAt:tombstone.updatedAt,retryCount:0});
    });
    set({accounts:get().accounts.filter(a=>a.id!==id)});
  },
  addTransaction:async(tx)=>{
    await db.transaction('rw',db.accounts,db.transactions,db.sync_queue,async()=>{
      const accounts=await db.accounts.toArray();
      await db.transactions.put(tx);
      await db.accounts.bulkPut(applyTransactionToAccounts(accounts,tx));
      await db.sync_queue.put({id:crypto.randomUUID(),entityType:'transaction',entityId:tx.id,operation:'upsert',payload:{...tx},clientUpdatedAt:tx.updatedAt,retryCount:0});
    });
    set({transactions:[...get().transactions.filter(t=>t.id!==tx.id),tx],accounts:get().accounts.map(a=>applyTransactionToAccounts(get().accounts,tx).find(u=>u.id===a.id)??a)});
  },
  revertTransaction:async(tx)=>{
    await db.transaction('rw',db.accounts,db.transactions,db.sync_queue,async()=>{
      const accounts=await db.accounts.toArray();
      const tombstone={...tx,deletedAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
      await db.transactions.put(tombstone);
      await db.accounts.bulkPut(revertTransactionFromAccounts(accounts,tx));
      await db.sync_queue.put({id:crypto.randomUUID(),entityType:'transaction',entityId:tx.id,operation:'soft_delete',payload:{deleted_at:tombstone.deletedAt,updated_at:tombstone.updatedAt},clientUpdatedAt:tombstone.updatedAt,retryCount:0});
    });
    set({transactions:get().transactions.filter(t=>t.id!==tx.id),accounts:get().accounts.map(a=>revertTransactionFromAccounts(get().accounts,tx).find(u=>u.id===a.id)??a)});
  },
  activatePlan:async(payload)=>{
    await (db.transaction as unknown as (mode:string,...args:unknown[])=>Promise<unknown>)('rw',db.accounts,db.bills,db.budget_categories,db.goals,db.income_sources,db.transactions,db.settings,db.sync_queue,async()=>{
      await db.accounts.bulkPut(payload.accounts);await db.bills.bulkPut(payload.bills);await db.budget_categories.bulkPut(payload.budgetCategories);
      await db.goals.bulkPut(payload.goals);await db.income_sources.bulkPut(payload.incomeSources);await db.transactions.bulkPut(payload.transactions);
      await db.settings.put({id:'app',...get().settings,...payload.settings,onboardingState:'completed'});
      const entities=[...payload.accounts.map(v=>({type:'account' as const,id:v.id,payload:v})),...payload.bills.map(v=>({type:'bill' as const,id:v.id,payload:v})),...payload.budgetCategories.map(v=>({type:'budget_category' as const,id:v.id,payload:v})),...payload.goals.map(v=>({type:'goal' as const,id:v.id,payload:v}))];
      for(const entity of entities)await db.sync_queue.put({id:crypto.randomUUID(),entityType:entity.type,entityId:entity.id,operation:'upsert',payload:{...entity.payload},clientUpdatedAt:new Date().toISOString(),retryCount:0});
    });
    set({accounts:payload.accounts,bills:payload.bills,budgetCategories:payload.budgetCategories,goals:payload.goals,incomeSources:payload.incomeSources,transactions:payload.transactions,settings:{...get().settings,...payload.settings,onboardingState:'completed'}});
  }
}));

import Dexie, { type EntityTable } from 'dexie';
import type { Account,Bill,BudgetCategory,Goal,Debt,Transaction,DataBundle,IncomeSource,Workspace,SpendingPatternProfile,PatternMemoryNote,ReceiptAttachment,ParsedTransactionDraft,AppSettings,SyncQueueItem } from '../types/finance';

export class FinanceDatabase extends Dexie {
  workspaces!:EntityTable<Workspace,'id'>;
  accounts!:EntityTable<Account,'id'>;
  income_sources!:EntityTable<IncomeSource,'id'>;
  bills!:EntityTable<Bill,'id'>;
  budget_categories!:EntityTable<BudgetCategory,'id'>;
  goals!:EntityTable<Goal,'id'>;
  debts!:EntityTable<Debt,'id'>;
  transactions!:EntityTable<Transaction,'id'>;
  receipts!:EntityTable<ReceiptAttachment,'id'>;
  import_drafts!:EntityTable<ParsedTransactionDraft,'id'>;
  data_bundles!:EntityTable<DataBundle,'id'>;
  spending_pattern_profiles!:EntityTable<SpendingPatternProfile,'id'>;
  pattern_memory_notes!:EntityTable<PatternMemoryNote,'id'>;
  sync_queue!:EntityTable<SyncQueueItem,'id'>;
  settings!:EntityTable<AppSettings & {id:string},'id'>;
  constructor(){
    super('PersonalFinancePlanner');
    this.version(1).stores({
      workspaces:'id,updatedAt,deletedAt',
      accounts:'id,workspaceId,updatedAt,deletedAt',
      income_sources:'id,workspaceId,nextPayday,updatedAt,deletedAt',
      bills:'id,workspaceId,dueDate,updatedAt,deletedAt',
      budget_categories:'id,workspaceId,month,updatedAt,deletedAt',
      goals:'id,workspaceId,deadline,updatedAt,deletedAt',
      debts:'id,workspaceId,updatedAt,deletedAt',
      transactions:'id,workspaceId,accountId,date,updatedAt,referenceId,deletedAt',
      receipts:'id,workspaceId,transactionId,createdAt',
      import_drafts:'id,status',
      data_bundles:'id,network,expiryDate,updatedAt,deletedAt',
      spending_pattern_profiles:'id,analysisYear,updatedAt',
      pattern_memory_notes:'id,tag,updatedAt,deletedAt',
      sync_queue:'id,entityType,entityId,clientUpdatedAt',
      settings:'id'
    });
  }
}
export const db=new FinanceDatabase();
export async function initializeDatabase(){
  try{
    await db.open();
    if(await db.settings.count()===0) await db.settings.put({id:'app',timezone:'Africa/Lagos',currency:'NGN',activeWorkspace:'personal',includeArchivedWorkspaces:false,onboardingState:'not_started',onboardingStep:1,emergencyFundBuffer:0,storeReceiptImages:true,enableLocalOcr:false,selectedModel:'openrouter/free',inflationBenchmarkRate:.1392,enableCloudSync:false,syncReceiptsToCloud:false});
    if(await db.workspaces.count()===0) await db.workspaces.put({id:'personal',label:'Personal',isPrimary:true,isArchived:false,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
  }catch(error){
    if(error instanceof DOMException&&error.name==='QuotaExceededError') throw new Error('Browser storage is full. Export a backup and free device storage.');
    throw error;
  }
}

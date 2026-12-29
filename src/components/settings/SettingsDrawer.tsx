import { Modal } from '../ui/Modal';
import { useFinanceStore } from '../../store/useFinanceStore';
import { createBackupEnvelope,migrateBackupPayload } from '../../lib/financeEngine';
import { db } from '../../db/database';

export function SettingsDrawer({open,onClose}:{open:boolean;onClose:()=>void}){
 const store=useFinanceStore();
 const exportJson=async()=>{
  const envelope=createBackupEnvelope({workspaces:store.workspaces,accounts:store.accounts,incomeSources:store.incomeSources,bills:store.bills,budgetCategories:store.budgetCategories,goals:store.goals,debts:store.debts,transactions:store.transactions,dataBundles:store.dataBundles,spendingPatternProfiles:store.patternProfiles,patternMemoryNotes:store.patternNotes,settings:store.settings});
  const url=URL.createObjectURL(new Blob([JSON.stringify(envelope,null,2)],{type:'application/json'}));
  const anchor=document.createElement('a');anchor.href=url;anchor.download='finance-backup-v3.0.json';anchor.click();URL.revokeObjectURL(url);
 };
 const importJson=async(file:File)=>{
  const payload=migrateBackupPayload(JSON.parse(await file.text()));
  await (db.transaction as unknown as (mode:string,...args:unknown[])=>Promise<unknown>)('rw',db.accounts,db.bills,db.budget_categories,db.goals,db.debts,db.income_sources,db.transactions,db.data_bundles,db.spending_pattern_profiles,db.pattern_memory_notes,db.workspaces,db.settings,async()=>{
   await db.workspaces.bulkPut(payload.data.workspaces);await db.accounts.bulkPut(payload.data.accounts);await db.income_sources.bulkPut(payload.data.incomeSources);
   await db.bills.bulkPut(payload.data.bills);await db.budget_categories.bulkPut(payload.data.budgetCategories);await db.goals.bulkPut(payload.data.goals);
   await db.debts.bulkPut(payload.data.debts);await db.transactions.bulkPut(payload.data.transactions);await db.data_bundles.bulkPut(payload.data.dataBundles);
   await db.spending_pattern_profiles.bulkPut(payload.data.spendingPatternProfiles);await db.pattern_memory_notes.bulkPut(payload.data.patternMemoryNotes);
   await db.settings.put({id:'app',...payload.data.settings,timezone:'Africa/Lagos',currency:'NGN',activeWorkspace:'personal',includeArchivedWorkspaces:false,onboardingState:payload.data.settings.onboardingState??'completed',onboardingStep:6,emergencyFundBuffer:0,storeReceiptImages:true,enableLocalOcr:false,selectedModel:'openrouter/free',inflationBenchmarkRate:.1392,enableCloudSync:false,syncReceiptsToCloud:false});
  });
  await store.hydrate();
 };
 return <Modal open={open} title="Settings" onClose={onClose}>
  <div className="step-grid">
   <label><input type="checkbox" checked={!!store.settings.reducedTransparency} onChange={e=>store.saveSettings({reducedTransparency:e.target.checked})}/> Reduced transparency</label>
   <label><input type="checkbox" checked={store.settings.enableCloudSync} onChange={e=>store.saveSettings({enableCloudSync:e.target.checked})}/> Enable cloud sync (optional)</label>
   <label className="form-field">OpenRouter model<input value={store.settings.selectedModel} onChange={e=>store.saveSettings({selectedModel:e.target.value})}/></label>
   <p className="step-copy">Free endpoints may log prompts. The API key remains local to this browser.</p>
   <button className="button" onClick={exportJson}>Export JSON backup</button>
   <label className="form-field">Import JSON backup<input type="file" accept="application/json" onChange={e=>e.target.files?.[0]&&importJson(e.target.files[0])}/></label>
   <button className="button" onClick={async()=>{await db.delete();location.reload()}}>Reset local data</button>
  </div>
 </Modal>
}

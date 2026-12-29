import type { Account, Transaction, Debt, AppSettings, BackupEnvelope, IncomeSource, Bill, Goal } from '../types/finance';

export function getTotalAvailableCash(accounts:Account[]):number {
  return accounts.filter(a=>!a.deletedAt).reduce((sum,a)=>a.includeInSafeToSpend ? sum+a.balance : sum,0);
}
export function getAccountTotals(accounts:Account[]) {
  const totals={spending:0,savings:0,investment:0};
  for(const a of accounts.filter(x=>!x.deletedAt)) totals[a.accountRole]+=a.balance;
  return totals;
}
export function calculateSafeToSpend(params:{accounts:Account[]; billsDueBeforePayday:number; goalsDue:number; debtsDue:number; daysUntilPayday:number}) {
  const cash=getTotalAvailableCash(params.accounts);
  const safe=Math.max(0,cash-params.billsDueBeforePayday-params.goalsDue-params.debtsDue);
  const daily=params.daysUntilPayday>0 ? safe/params.daysUntilPayday : safe;
  return { cash, safe, dailyAllowance:daily, status:safe<=0?'Over':daily<1?'Tight':'On track' as const };
}
export function getActivePaydayDate(incomeSources:IncomeSource[], now=new Date()) {
  const primary=incomeSources.filter(i=>!i.deletedAt).sort((a,b)=>new Date(a.nextPayday).getTime()-new Date(b.nextPayday).getTime())[0];
  return primary?.nextPayday ?? now.toISOString();
}
export function getExpectedCycleInflows(incomeSources:IncomeSource[], now=new Date()) {
  const cutoff=getActivePaydayDate(incomeSources,now);
  return incomeSources.filter(i=>!i.deletedAt && new Date(i.nextPayday)<=new Date(cutoff)).reduce((n,i)=>n+i.amount,0);
}
export function calculateInflationAdjustedGoal(goal:Goal, inflationRate:number) {
  const remaining=Math.max(0,goal.targetAmount-goal.currentAmount);
  return goal.adjustForInflation ? remaining*(1+inflationRate) : remaining;
}
export function processPaydayRollover(settings:AppSettings, paydayKey:string) {
  if(settings.lastRolloverPaydayKey===paydayKey) return {applied:false,settings};
  return {applied:true,settings:{...settings,lastRolloverPaydayKey:paydayKey}};
}
export function evaluateDataHealth(transactions:Transaction[], balanceAsOf:string) {
  const historical=transactions.filter(t=>t.isHistoricalBaseline);
  return { transactionCount:transactions.length,historicalCount:historical.length,missingBaselineRows:historical.length===0,duplicateReferences:new Set(transactions.map(t=>t.referenceId).filter(Boolean)).size};
}
export function generateDailyBalanceProjection(accounts:Account[], dailyChange:number, days:number) {
  const start=getTotalAvailableCash(accounts);
  return Array.from({length:Math.max(0,days)+1},(_,i)=>({day:i,balance:start+dailyChange*i}));
}
export function calculateAmortisation(principal:number, annualRate:number, monthlyPayment:number, months=360) {
  const r=annualRate/12/100;
  let balance=principal;
  const rows=[];
  for(let i=1;i<=months&&balance>0;i++){
    const interest=balance*r;
    const principalPaid=Math.max(0,Math.min(balance,monthlyPayment-interest));
    balance=Math.max(0,balance-principalPaid);
    rows.push({month:i,interest,principalPaid,balance});
  }
  return rows;
}
export function applyTransactionToAccounts(accounts:Account[], tx:Transaction):Account[] {
  if(tx.isHistoricalBaseline && tx.affectsOpeningBalance===false) return accounts;
  return accounts.map(account=>{
    if(account.id!==tx.accountId && !(tx.type==='transfer' && account.id===tx.toAccountId)) return account;
    const delta=tx.type==='income'?tx.amount:tx.type==='expense'?-(tx.amount+(tx.feeAmount??0)):account.id===tx.accountId?-tx.amount-(tx.feeAmount??0):tx.amount;
    return {...account,balance:account.balance+delta,updatedAt:tx.updatedAt};
  });
}
export function revertTransactionFromAccounts(accounts:Account[], tx:Transaction):Account[] {
  if(tx.isHistoricalBaseline && tx.affectsOpeningBalance===false) return accounts;
  return accounts.map(account=>{
    if(account.id!==tx.accountId && !(tx.type==='transfer'&&account.id===tx.toAccountId)) return account;
    const delta=tx.type==='income'?tx.amount:tx.type==='expense'?-(tx.amount+(tx.feeAmount??0)):account.id===tx.accountId?-tx.amount-(tx.feeAmount??0):tx.amount;
    return {...account,balance:account.balance-delta,updatedAt:tx.updatedAt};
  });
}
export function calculatePeriodCashFlow(transactions:Transaction[], start:string,end:string) {
  const s=new Date(start).getTime(), e=new Date(end).getTime();
  const rows=transactions.filter(t=>{const d=new Date(t.date).getTime();return d>=s&&d<=e&&!t.isHistoricalBaseline&&!t.deletedAt});
  const income=rows.filter(t=>t.type==='income').reduce((n,t)=>n+t.amount,0);
  const outflow=rows.filter(t=>t.type==='expense').reduce((n,t)=>n+t.amount+(t.feeAmount??0),0);
  return {income,outflow,net:income-outflow};
}
export function parseNaturalLanguageEntry(input:string) {
  const amountMatch=input.replace(/,/g,'').match(/(?:₦|ngn|naira)?\s*(\d+(?:\.\d{1,2})?)/i);
  const amount=amountMatch?Number(amountMatch[1]):0;
  const lower=input.toLowerCase();
  const categoryMap:[RegExp,string][]=[[/(food|meal|restaurant|lunch|dinner)/,'Food'],[/(transport|fuel|bus|taxi|ride)/,'Transport'],[/(data|internet|airtime)/,'Mobile Data'],[/(bill|utility|power|electric)/,'Utilities'],[/(health|medicine|hospital)/,'Health'],[/(subscription|stream)/,'Subscriptions']];
  const category=categoryMap.find(([r])=>r.test(lower))?.[1]??'Miscellaneous';
  const type=/(received|income|salary|pay|credit)/.test(lower)?'income':'expense';
  return {type:type as Transaction['type'],amount,category,description:input};
}
export function parseReceiptText(text:string) {
  const amount=text.match(/(?:₦|NGN)\s*([\d,]+(?:\.\d{2})?)/i)?.[1]?.replace(/,/g,'');
  const date=text.match(/(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4})/)?.[1];
  return {amount:amount?Number(amount):null,date:date??null,rawText:text};
}
export function detectDuplicateTransaction(tx:Transaction, existing:Transaction[]) {
  return existing.find(e=>e.referenceId&&tx.referenceId&&e.referenceId===tx.referenceId || (!tx.referenceId&&e.amount===tx.amount&&e.date.slice(0,10)===tx.date.slice(0,10)&&e.payeeOrSender===tx.payeeOrSender));
}
export function createBackupEnvelope(data:BackupEnvelope['data'], exportedAt=new Date().toISOString(), appVersion='3.0.0'):BackupEnvelope {
  return {schemaVersion:'3.0',appVersion,exportedAt,lastSyncedCursor:undefined,data};
}
export function migrateBackupPayload(payload:unknown):BackupEnvelope {
  const root=payload as {schemaVersion?:string; appVersion?:string; exportedAt?:string; data?:Partial<BackupEnvelope['data']>};
  if(root.schemaVersion==='3.0') return root as BackupEnvelope;
  const legacy=root.data??{};
  const accounts=(legacy.accounts??[]).map(a=>{
    const record=a as Account;
    return {...record,openingBalance:record.openingBalance??record.balance??0,balanceAsOf:record.balanceAsOf??root.exportedAt??new Date().toISOString()};
  });
  return {schemaVersion:'3.0',appVersion:root.appVersion??'migrated',exportedAt:root.exportedAt??new Date().toISOString(),data:{
    workspaces:legacy.workspaces??[],accounts,incomeSources:legacy.incomeSources??[],bills:legacy.bills??[],
    budgetCategories:legacy.budgetCategories??[],goals:legacy.goals??[],debts:legacy.debts??[],
    transactions:legacy.transactions??[],dataBundles:legacy.dataBundles??[],
    spendingPatternProfiles:legacy.spendingPatternProfiles??[],patternMemoryNotes:legacy.patternMemoryNotes??[],
    settings:{...(legacy.settings??{}),onboardingState:legacy.accounts?.length?'completed':'not_started'}
  }};
}

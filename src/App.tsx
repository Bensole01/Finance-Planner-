import { useEffect,useState,type ComponentProps } from 'react';
import { AmbientWaterBackdrop } from './components/ui/AmbientWaterBackdrop';
import { OnboardingStudio } from './components/onboarding/OnboardingStudio';
import { AppShell } from './components/layout/AppShell';
import { MoreRoutesSheet } from './components/layout/MoreRoutesSheet';
import { MoneyEntrySheet } from './components/entry/MoneyEntrySheet';
import { ChatDrawer } from './components/ai/ChatDrawer';
import { SettingsDrawer } from './components/settings/SettingsDrawer';
import { ReceiptImportPanel } from './components/entry/ReceiptImportPanel';
import { ImportReviewQueue } from './components/entry/ImportReviewQueue';
import { classifyTransactionTiming } from './lib/dateUtils';
import { OverviewPage } from './pages/OverviewPage';
import { SpendingPage } from './pages/SpendingPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { BillsPage } from './pages/BillsPage';
import { GoalsPage } from './pages/GoalsPage';
import { DebtsPage } from './pages/DebtsPage';
import { ReportsPage } from './pages/ReportsPage';
import { DataTrackerPage } from './pages/DataTrackerPage';
import { useFinanceStore } from './store/useFinanceStore';

export default function App(){
 const store=useFinanceStore();const [route,setRoute]=useState('Overview');const [entry,setEntry]=useState(false);const [more,setMore]=useState(false);const [chat,setChat]=useState(false);const [settings,setSettings]=useState(false);
 const [receipt,setReceipt]=useState(false);
 const [review,setReview]=useState(false);
 useEffect(()=>{store.hydrate()},[]);
 useEffect(()=>{document.documentElement.classList.toggle('reduced-transparency',!!store.settings.reducedTransparency)},[store.settings.reducedTransparency]);
 if(!store.hydrated)return <div className="onboarding"><AmbientWaterBackdrop/><div className="glass-panel glass-elevated card">Loading local finance data...</div></div>;
 if(store.settings.onboardingState!=='completed')return <><AmbientWaterBackdrop/><OnboardingStudio/></>;
 const navigate=(r:string)=>{if(r==='More'){setMore(true);return}if(r==='AI'){setChat(true);return}if(r==='Settings'){setSettings(true);return}if(r==='Plan')setRoute('Budgets');else setRoute(r)};
 let page;
 if(route==='Spending')page=<SpendingPage/>;else if(route==='Budgets'||route==='Plan')page=<BudgetsPage/>;else if(route==='Bills')page=<BillsPage/>;else if(route==='Goals')page=<GoalsPage/>;else if(route==='Debts')page=<DebtsPage/>;else if(route==='Reports'||route==='AI Pattern Profile')page=<ReportsPage/>;else if(route==='Data Tracker')page=<DataTrackerPage/>;  else page=<OverviewPage onAdd={()=>setEntry(true)}/>;
 const approveImportedDraft=async(draft:Parameters<NonNullable<ComponentProps<typeof ImportReviewQueue>['onApprove']>>[0])=>{
  const account=store.accounts.find(a=>a.includeInSafeToSpend)||store.accounts[0];
  if(!account||draft.amount===null)return;
  const now=new Date().toISOString();
  const occurred=draft.date??now;
  const timing=classifyTransactionTiming(occurred,account.balanceAsOf);
  let affectsOpeningBalance=timing.affectsOpeningBalance;
  if(timing.isSameDayAsSnapshot){
   affectsOpeningBalance=!window.confirm('Already included in the current balance you entered?');
  }
  await store.addTransaction({
   id:draft.id,workspaceId:'personal',accountId:account.id,type:draft.suggestedType,
   categoryId:draft.suggestedCategory??'Miscellaneous',amount:draft.amount,date:occurred,importedAt:now,
   description:draft.payeeOrSender??'Imported transaction',payeeOrSender:draft.payeeOrSender,
   referenceId:draft.referenceId,isRecurring:false,createdAt:now,updatedAt:now,source:'alert_paste',
   isHistoricalBaseline:timing.isHistoricalBaseline,affectsOpeningBalance
  });
 };
 return <><AmbientWaterBackdrop/><AppShell activeRoute={route} onNavigate={navigate} onAdd={()=>setEntry(true)}>{page}</AppShell><MoreRoutesSheet open={more} onClose={()=>setMore(false)} onNavigate={navigate}/><MoneyEntrySheet open={entry} onClose={()=>setEntry(false)} onReceipt={()=>setReceipt(true)}/><ReceiptImportPanel open={receipt} onClose={()=>setReceipt(false)} onReview={()=>setReview(true)}/><ImportReviewQueue open={review} onClose={()=>setReview(false)} onApprove={approveImportedDraft}/><ChatDrawer open={chat} onClose={()=>setChat(false)}/><SettingsDrawer open={settings} onClose={()=>setSettings(false)}/></>;
}

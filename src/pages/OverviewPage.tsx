import { useEffect,useState } from 'react';
import { Card } from '../components/ui/Card';
import { GlassPanel } from '../components/ui/GlassPanel';
import { StatusPills } from '../components/ui/StatusPills';
import { useFinanceStore } from '../store/useFinanceStore';
import { formatLagosDateTime,getLagosNow,LAGOS_ZONE } from '../lib/dateUtils';
import { calculateSafeToSpend } from '../lib/financeEngine';
import { fromZonedTime } from 'date-fns-tz';

export function OverviewPage({onAdd}:{onAdd:()=>void}){
 const store=useFinanceStore();
 const [context,setContext]=useState(getLagosNow());
 useEffect(()=>{const id=setInterval(()=>setContext(getLagosNow()),1000);return()=>clearInterval(id)},[]);
 const now=new Date(context.nowUtcIso);
 const payday=store.incomeSources.filter(i=>!i.deletedAt&&new Date(i.nextPayday)>=now)
  .sort((a,b)=>new Date(a.nextPayday).getTime()-new Date(b.nextPayday).getTime())[0]?.nextPayday;
 const [currentYear,currentMonth]=context.currentMonth.split('-').map(Number);
 const nextMonth=new Date(Date.UTC(currentYear!,currentMonth!,1)).toISOString().slice(0,7);
 const horizon=payday?new Date(payday):fromZonedTime(`${nextMonth}-01T00:00:00`,LAGOS_ZONE);
 const billsDue=store.bills.filter(b=>!b.deletedAt&&!b.isPaid&&new Date(b.dueDate)<=horizon).reduce((n,b)=>n+b.amount,0);
 const goalsDue=store.goals.filter(g=>!g.deletedAt).reduce((n,g)=>n+g.monthlyContribution,0);
 const debtsDue=store.debts.filter(d=>!d.deletedAt).reduce((n,d)=>n+d.minimumMonthlyPayment,0);
 const daysUntilPayday=Math.max(1,Math.ceil((horizon.getTime()-now.getTime())/86400000));
 const safe=calculateSafeToSpend({accounts:store.accounts,billsDueBeforePayday:billsDue,goalsDue,debtsDue,daysUntilPayday});
 const monthStart=fromZonedTime(`${context.currentMonth}-01T00:00:00`,LAGOS_ZONE).getTime();
 const monthSpend=store.transactions.filter(t=>!t.deletedAt&&t.type==='expense'&&new Date(t.date).getTime()>=monthStart&&new Date(t.date).getTime()<=now.getTime())
  .reduce((sum,t)=>sum+t.amount+(t.feeAmount??0),0);
 const budgetTotal=store.budgetCategories.filter(b=>!b.deletedAt&&b.month===context.currentMonth).reduce((sum,b)=>sum+b.allocatedAmount,0);
 const recent=store.transactions.filter(t=>!t.deletedAt).sort((a,b)=>new Date(b.date).getTime()-new Date(a.date).getTime()).slice(0,5);
 return <div className="route-page">
  <StatusPills/>
  <header className="overview-heading">
   <p className="mono" aria-live="off">{formatLagosDateTime(context.nowIsoLagos)}</p>
   <h1>Your money, clearly.</h1>
   <p className="step-copy">A view of what you have recorded. No estimates are shown as facts.</p>
  </header>
  <div className="bento">
   <GlassPanel elevated className="card overview-total">
    <p className="step-copy">Available across spending accounts</p>
    <div className="hero-number currency">₦{safe.cash.toLocaleString()}</div>
    {store.accounts.length===0&&<p className="step-copy">Add an account to see your recorded balance.</p>}
    <button className="button primary" onClick={onAdd}>Add activity</button>
   </GlassPanel>
   <Card><h2>Estimated safe to spend</h2><div className="hero-number currency">₦{safe.safe.toLocaleString()}</div>
    <p className="step-copy">{safe.status} · includes recorded bills, goal contributions and debt payments before {payday?'your next payday':'month end'}.</p>
    <div className="inset-grid"><div className="inset">Bills <b className="currency">₦{billsDue.toLocaleString()}</b></div><div className="inset">Goals <b className="currency">₦{goalsDue.toLocaleString()}</b></div><div className="inset">Debt payments <b className="currency">₦{debtsDue.toLocaleString()}</b></div><div className="inset">Days <b>{daysUntilPayday}</b></div></div>
   </Card>
   <Card><h2>This month</h2><p className="step-copy">Recorded spending</p><div className="hero-number currency">₦{monthSpend.toLocaleString()}</div><p>Budgeted: <span className="currency">₦{budgetTotal.toLocaleString()}</span></p></Card>
   <Card><h2>Coming up</h2>{store.bills.filter(b=>!b.deletedAt&&!b.isPaid).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).slice(0,4).map(b=><p key={b.id}>{b.name} · <span className="currency">₦{b.amount.toLocaleString()}</span></p>)}{!store.bills.some(b=>!b.deletedAt&&!b.isPaid)&&<p className="step-copy">No unpaid bills recorded.</p>}</Card>
   <Card className="zone-d"><h2>Recent activity</h2>{recent.length?recent.map(t=><div className="activity-row" key={t.id}><span><b>{t.description}</b><small>{formatLagosDateTime(t.date)}</small></span><span className={`currency ${t.type==='income'?'positive':''}`}>{t.type==='income'?'+':'−'}₦{t.amount.toLocaleString()}</span></div>):<p className="step-copy">Your activity will appear here after you add or import a transaction.</p>}</Card>
   <Card><h2>Budgets</h2>{store.budgetCategories.filter(b=>!b.deletedAt&&b.month===context.currentMonth).length?store.budgetCategories.filter(b=>!b.deletedAt&&b.month===context.currentMonth).map(b=><p key={b.id}>{b.name} · <span className="currency">₦{b.allocatedAmount.toLocaleString()}</span></p>):<p className="step-copy">No approved budgets for this month.</p>}</Card>
   <Card><h2>Goals</h2>{store.goals.filter(g=>!g.deletedAt).length?store.goals.filter(g=>!g.deletedAt).map(g=><p key={g.id}>{g.name} · <span className="currency">₦{g.currentAmount.toLocaleString()} of ₦{g.targetAmount.toLocaleString()}</span></p>):<p className="step-copy">No approved goals yet.</p>}</Card>
  </div>
 </div>;
}

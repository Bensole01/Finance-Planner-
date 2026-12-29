import { useEffect,useState } from 'react';
import { Card } from '../components/ui/Card';
import { GlassPanel } from '../components/ui/GlassPanel';
import { StatusPills } from '../components/ui/StatusPills';
import { useFinanceStore } from '../store/useFinanceStore';
import { formatLagosDateTime,getLagosNow } from '../lib/dateUtils';
import { calculateSafeToSpend } from '../lib/financeEngine';

export function OverviewPage({onAdd}:{onAdd:()=>void}){
 const store=useFinanceStore();
 const [context,setContext]=useState(getLagosNow());
 useEffect(()=>{const id=setInterval(()=>setContext(getLagosNow()),1000);return()=>clearInterval(id)},[]);
 const safe=calculateSafeToSpend({accounts:store.accounts,billsDueBeforePayday:0,goalsDue:0,debtsDue:0,daysUntilPayday:1});
 return <div className="route-page">
  <StatusPills/>
  <div className="bento">
   <GlassPanel elevated className="card">
    <p className="mono" aria-live="off">{formatLagosDateTime(context.nowIsoLagos)}</p>
    <h1>You can spend safely</h1><button className="button primary" onClick={onAdd}>Quick entry</button>
   </GlassPanel>
   <Card><h2>Safe-to-Spend</h2><div className="hero-number currency">₦{safe.safe.toLocaleString()}</div>
    <div className="inset-grid"><div className="inset">Spendable Cash</div><div className="inset">Bills</div><div className="inset">Goals</div><div className="inset">Debts</div></div>
   </Card>
   <Card><h2>Coming Up</h2>{store.bills.length?store.bills.map(b=><p key={b.id}>{b.name}</p>):<p className="step-copy">Nothing due yet</p>}</Card>
   <Card className="zone-d"><h2>Money in the Bank</h2><p className="step-copy">Add activity to build the live balance chart.</p></Card>
   <Card><h2>Budgets</h2>{store.budgetCategories.length?store.budgetCategories.map(b=><p key={b.id}>{b.name} · <span className="currency">₦{b.allocatedAmount.toLocaleString()}</span></p>):<p className="step-copy">No approved envelopes yet</p>}</Card>
   <Card className="zone-f"><h2>Goals</h2>{store.goals.length?store.goals.map(g=><p key={g.id}>{g.name}</p>):<p className="step-copy">No goals yet</p>}</Card>
  </div>
 </div>;
}

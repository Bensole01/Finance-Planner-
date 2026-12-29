import { useFinanceStore } from '../store/useFinanceStore';
export function GoalsPage(){const rows=useFinanceStore(s=>s.goals);return <section className="route-page"><h1>Goals</h1>{rows.map(r=><div className="glass-panel glass-base card" key={r.id}>{r.name} · <span className="mono">₦{r.currentAmount.toLocaleString()} / ₦{r.targetAmount.toLocaleString()}</span></div>)}</section>}

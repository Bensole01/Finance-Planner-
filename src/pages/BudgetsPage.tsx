import { useFinanceStore } from '../store/useFinanceStore';
export function BudgetsPage(){const rows=useFinanceStore(s=>s.budgetCategories);return <section className="route-page"><h1>Budgets</h1>{rows.map(r=><div className="glass-panel glass-base card" key={r.id}>{r.name} · <span className="mono">₦{r.allocatedAmount.toLocaleString()}</span></div>)}</section>}

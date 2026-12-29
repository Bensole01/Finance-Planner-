import { useFinanceStore } from '../store/useFinanceStore';
export function DebtsPage(){const rows=useFinanceStore(s=>s.debts);return <section className="route-page"><h1>Debts</h1>{rows.map(r=><div className="glass-panel glass-base card" key={r.id}>{r.name}</div>)}</section>}

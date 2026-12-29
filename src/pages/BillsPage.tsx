import { useFinanceStore } from '../store/useFinanceStore';
export function BillsPage(){const rows=useFinanceStore(s=>s.bills);return <section className="route-page"><h1>Bills</h1>{rows.map(r=><div className="glass-panel glass-base card" key={r.id}>{r.name}</div>)}</section>}

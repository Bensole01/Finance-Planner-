import { useFinanceStore } from '../store/useFinanceStore';
export function DataTrackerPage(){const rows=useFinanceStore(s=>s.dataBundles);return <section className="route-page"><h1>Data & Telecoms</h1>{rows.length?rows.map(r=><div className="glass-panel glass-base card" key={r.id}>{r.bundleName}</div>):<p className="step-copy">No data bundles logged</p>}</section>}

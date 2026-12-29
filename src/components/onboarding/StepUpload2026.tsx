import { useState } from 'react';
import { Button } from '../ui/Button';
import { ImportReviewQueue } from '../entry/ImportReviewQueue';

export function StepUpload2026({onBack,onNext}:{onBack:()=>void;onNext:(skipped:boolean)=>void}){
 const [count,setCount]=useState(0);
 const [review,setReview]=useState(false);
 return <div>
  <h2>Upload historical activity</h2>
  <p className="step-copy">PDF, CSV, receipts, or pasted bank alerts are reviewed before approval.</p>
  <div className="coverage" aria-label="Monthly coverage">{Array.from({length:12},(_,i)=><span key={i} className={i<count?'covered':''}/>)}</div>
  <label className="form-field">Files
   <input type="file" multiple accept=".csv,.pdf,image/*" onChange={e=>setCount(e.target.files?.length??0)}/>
  </label>
  <button className="button ghost" onClick={()=>setReview(true)}>Review pasted bank alert</button>
  <ImportReviewQueue open={review} onClose={()=>setReview(false)} onApprove={()=>setCount(1)}/>
  <div className="step-actions">
   <Button variant="ghost" onClick={onBack}>Back</Button>
   <Button variant="ghost" onClick={()=>onNext(true)}>Skip for now</Button>
   <Button onClick={()=>onNext(false)}>Continue</Button>
  </div>
 </div>
}

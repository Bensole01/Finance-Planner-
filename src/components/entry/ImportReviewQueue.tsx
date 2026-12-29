import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { parseNigerianBankAlert } from '../../lib/receiptParser';
import type { ParsedTransactionDraft } from '../../types/finance';

export function ImportReviewQueue({
  open,
  onClose,
  text='',
  onApprove,
}:{
  open:boolean;
  onClose:()=>void;
  text?:string;
  onApprove?: (draft:ParsedTransactionDraft)=>void;
}){
  const [raw,setRaw]=useState(text);
  const draft=parseNigerianBankAlert(raw);
  return <Modal open={open} title="Import Review Queue" onClose={onClose}>
    <label className="form-field">Bank alert text
      <textarea className="inset" style={{width:'100%',minHeight:140,padding:12}} value={raw} onChange={e=>setRaw(e.target.value)} placeholder="Paste bank alert text"/>
    </label>
    <p role="status" aria-live="polite">Confidence: {draft.confidence}</p>
    {draft.amount!==null&&<p className="currency">₦{draft.amount.toLocaleString()}</p>}
    <div className="step-actions">
      <button className="button ghost" onClick={onClose}>Discard</button>
      <button className="button primary" disabled={!draft.amount} onClick={()=>{onApprove?.(draft);onClose()}}>Approve draft</button>
    </div>
  </Modal>
}

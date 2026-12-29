import type { ParsedTransactionDraft } from '../types/finance';

export function parseNigerianBankAlert(text:string):ParsedTransactionDraft {
  const amountMatch=text.match(/(?:₦|NGN)\s*([0-9][0-9,]*(?:\.[0-9]{2})?)/i);
  const ref=text.match(/(?:ref(?:erence)?|txn(?:\s*id)?)[\s:#-]*([A-Za-z0-9-]+)/i)?.[1];
  const lower=text.toLowerCase();
  const provider=(['OPay','Sterling','Kuda','GTBank','Access','Moniepoint'] as const).find(p=>lower.includes(p.toLowerCase()));
  const fee=lower.includes('stamp duty')||lower.includes('50')?50:0;
  const sms=lower.match(/(?:sms|sms fee)[^\d]*(?:₦|ngn)?\s*(\d+(?:\.\d+)?)\b/i);
  const smsFee=sms?Number(sms[1]):0;
  return {id:crypto.randomUUID(),status:'pending',suggestedType:/credit|received|deposit|salary/i.test(text)?'income':'expense',
    amount:amountMatch?Number(amountMatch[1].replace(/,/g,'')):null,date:null,
    payeeOrSender:provider ? provider : undefined,referenceId:ref,rawText:text,
    suggestedCategory:fee||smsFee?'Bank Fees':'Miscellaneous',
    confidence:amountMatch&&provider?'high':amountMatch?'medium':'low',
    feeAmount:fee+smsFee} as ParsedTransactionDraft & {feeAmount:number};
}
export function detectDuplicateDraft(draft:ParsedTransactionDraft, existing:unknown[]){
  return existing.find((item)=>{
    const tx=item as {referenceId?:string;amount:number;date:string;payeeOrSender?:string};
    return draft.referenceId&&tx.referenceId===draft.referenceId || (!draft.referenceId&&tx.amount===draft.amount&&tx.date.slice(0,10)===(draft.date??'').slice(0,10)&&tx.payeeOrSender===draft.payeeOrSender);
  }) as {id:string}|undefined;
}

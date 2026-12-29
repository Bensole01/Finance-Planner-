import { describe,it,expect } from 'vitest';
import { parseNigerianBankAlert,detectDuplicateDraft } from '../src/lib/receiptParser';
describe('Nigerian bank alert parser',()=>{
 for(const provider of ['OPay','Sterling','Kuda','GTBank','Access','Moniepoint']){
  it(`parses ${provider}`,()=>{const d=parseNigerianBankAlert(`${provider}: debit NGN 12,500 Ref 12345`);expect(d.amount).toBe(12500)});
 }
 it('includes Sterling fees',()=>{const d=parseNigerianBankAlert('Sterling: Stamp duty NGN 50. SMS fee NGN 6.') as typeof parseNigerianBankAlert extends never?never:ReturnType<typeof parseNigerianBankAlert>&{feeAmount:number};expect(d.feeAmount).toBeGreaterThanOrEqual(56)});
 it('detects duplicates',()=>{const d=parseNigerianBankAlert('OPay: NGN 500 Ref ABC123');expect(detectDuplicateDraft(d,[{id:'old',referenceId:'ABC123',amount:500,date:'2026-12-29',payeeOrSender:'OPay'}])?.id).toBe('old')});
});

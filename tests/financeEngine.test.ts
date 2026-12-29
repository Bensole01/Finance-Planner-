import { describe,it,expect } from 'vitest';
import { calculateSafeToSpend,getTotalAvailableCash,applyTransactionToAccounts,revertTransactionFromAccounts,detectDuplicateTransaction,migrateBackupPayload } from '../src/lib/financeEngine';
import { syntheticAccount,transaction } from './fixtures/syntheticTransactions';

describe('deterministic finance engine',()=>{
 it('calculates safe-to-spend and excludes savings',()=>{
  const savings={...syntheticAccount,id:'savings',balance:50000,accountRole:'savings' as const,includeInSafeToSpend:false};
  expect(getTotalAvailableCash([syntheticAccount,savings])).toBe(100000);
  expect(calculateSafeToSpend({accounts:[syntheticAccount,savings],billsDueBeforePayday:20000,goalsDue:10000,debtsDue:5000,daysUntilPayday:5}).safe).toBe(65000);
 });
 it('guards historical baseline mutations',()=>{
  const tx=transaction({isHistoricalBaseline:true,affectsOpeningBalance:false,amount:5000});
  expect(applyTransactionToAccounts([syntheticAccount],tx)[0].balance).toBe(100000);
  expect(revertTransactionFromAccounts([syntheticAccount],tx)[0].balance).toBe(100000);
 });
 it('detects reference and same-day duplicates',()=>{
  const tx=transaction({referenceId:'REF-1'});
  expect(detectDuplicateTransaction(tx,[transaction({referenceId:'REF-1'})])?.id).toBe('tx-1');
 });
 it('migrates 2.1 to 3.0',()=>{
  const result=migrateBackupPayload({schemaVersion:'2.1',exportedAt:'2026-12-29T09:00:00Z',data:{accounts:[{...syntheticAccount,openingBalance:undefined,balanceAsOf:undefined}]}});
  expect(result.schemaVersion).toBe('3.0');expect(result.data.accounts[0].openingBalance).toBe(100000);expect(result.data.accounts[0].balanceAsOf).toBeTruthy();
 });
});

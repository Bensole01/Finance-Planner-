import { describe,it,expect } from 'vitest';
import { analyzeSpendingPatterns } from '../src/lib/patternAnalyzer';
import { transaction } from './fixtures/syntheticTransactions';
describe('pattern analyzer',()=>{
 it('detects recurring candidates, H1/H2 drift, and fees',()=>{
  const txs=[];
  for(let i=1;i<=6;i++)txs.push(transaction({id:`h1-${i}`,date:`2026-0${i}-10T10:00:00+01:00`,amount:10000,payeeOrSender:'Power'}));
  for(let i=7;i<=12;i++)txs.push(transaction({id:`h2-${i}`,date:`2026-${i}-10T10:00:00+01:00`,amount:14000,payeeOrSender:'Power'}));
  txs.push(transaction({id:'fee',date:'2026-11-12T10:00:00+01:00',amount:50,payeeOrSender:'Bank',description:'Stamp duty'}));
  const profile=analyzeSpendingPatterns(txs,2026,'2026-12-29T09:00:00+01:00');
  expect(profile.monthsCovered.length).toBe(12);expect(profile.recurringCandidates.length).toBeGreaterThan(0);expect(profile.h2MonthlyExpenseAvg).toBeGreaterThan(profile.h1MonthlyExpenseAvg??0);expect(profile.microFeeTotal).toBeGreaterThanOrEqual(50);
 });
});

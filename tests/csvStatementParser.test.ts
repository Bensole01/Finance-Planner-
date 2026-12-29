import { describe,it,expect } from 'vitest';
import { parseCsvRows,mapCsvRow } from '../src/lib/csvStatementParser';

describe('CSV statement parser',()=>{
 it('maps quoted fields and commas',()=>{
  const rows=parseCsvRows('Date,Amount,Description,Reference\n12/12/2026,"1,250.00","Synthetic purchase","REF-1"');
  expect(rows).toHaveLength(1);
  expect(mapCsvRow(rows[0]!,{date:'Date',amount:'Amount',description:'Description',reference:'Reference'})).toEqual({
   date:'12/12/2026',amount:1250,description:'Synthetic purchase',referenceId:'REF-1'
  });
 });
});

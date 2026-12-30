import { describe, expect, it } from 'vitest';
import { parseStatementText } from '../src/lib/statementImport';
import { splitCsvLine } from '../src/lib/csvStatementParser';
import { parseLagosDateTime } from '../src/lib/dateUtils';

describe('statement import parser', () => {
  it('maps debit and credit columns without retaining the source rows', () => {
    expect(splitCsvLine('28/12/2026,Groceries,"12,500",,TX-1')).toEqual(['28/12/2026', 'Groceries', '12,500', '', 'TX-1']);
    expect(Number.isFinite(parseLagosDateTime('28/12/2026').getTime())).toBe(true);
    const result = parseStatementText([
      'Date,Description,Debit,Credit,Reference',
      '28/12/2026,Food market,"12,500",,TX-1',
      '29/12/2026,Monthly pay,,150000,TX-2'
    ].join('\n'));

    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toMatchObject({ amount: 12500, type: 'expense', categoryId: 'Food', referenceId: 'TX-1' });
    expect(result.rows[0]?.date).toContain('2026-12-27');
    expect(result.rows[1]).toMatchObject({ amount: 150000, type: 'income', referenceId: 'TX-2' });
    expect(result.rows[0]).not.toHaveProperty('rawText');
  });

  it('rejects an unsupported table format explicitly', () => {
    expect(() => parseStatementText('Date,Description\n28/12/2026,Groceries')).toThrow(/could not be mapped/i);
  });

  it('reports invalid rows alongside valid ones and fails when none can be parsed', () => {
    const result = parseStatementText('Date,Description,Amount\n28/12/2026,Groceries,500\nbad,Groceries,0');
    expect(result.rows).toHaveLength(1);
    expect(result.rejectedRows).toBe(1);
    expect(() => parseStatementText('Date,Description,Amount\nbad,Groceries,0')).toThrow(/no usable transactions/i);
  });
});

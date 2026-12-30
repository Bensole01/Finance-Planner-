import { parseLagosDateTime } from './dateUtils';
import { splitCsvLine } from './csvStatementParser';

export interface StatementTransaction {
  date: string;
  amount: number;
  type: 'income' | 'expense';
  description: string;
  referenceId?: string;
  categoryId: string;
}

export interface StatementParseResult {
  rows: StatementTransaction[];
  rejectedRows: number;
}

const normalizeHeader = (value: string) => value.toLowerCase().replace(/[^a-z]/g, '');

function parseDate(raw: string): string | null {
  const value = raw.trim();
  const dayFirst = value.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  const date = dayFirst
    ? parseLagosDateTime(value.replace(/[.-]/g, '/'))
    : new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

function parseAmount(raw: string | undefined): number {
  if (!raw) return 0;
  const negative = /^\s*\(.*\)\s*$/.test(raw) || /^\s*-/.test(raw);
  const value = Number(raw.replace(/[₦,\s()]/g, '').replace(/^(NGN|N)/i, '').replace(/^-/, ''));
  return Number.isFinite(value) ? (negative ? -Math.abs(value) : Math.abs(value)) : 0;
}

function categoryFor(description: string): string {
  const text = description.toLowerCase();
  if (/food|meal|restaurant|grocery|market/.test(text)) return 'Food';
  if (/transport|fuel|bus|taxi|ride/.test(text)) return 'Transport';
  if (/data|internet|airtime/.test(text)) return 'Mobile Data';
  if (/electric|power|utility|water bill/.test(text)) return 'Utilities';
  if (/health|medicine|hospital|pharmacy/.test(text)) return 'Health';
  if (/subscription|stream/.test(text)) return 'Subscriptions';
  return 'Miscellaneous';
}

function splitRow(line: string): string[] {
  return line.includes('\t') ? line.split('\t').map(value => value.trim()) : splitCsvLine(line).map(value => value.trim());
}

export function parseStatementText(text: string): StatementParseResult {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (lines.length < 2) throw new Error('No statement table rows were found. Export the statement as CSV and try again.');

  const headers = splitRow(lines[0]!).map(normalizeHeader);
  const find = (candidates: string[]) => headers.findIndex(header => candidates.some(candidate => header === candidate || header.startsWith(candidate)));
  const dateIndex = find(['date', 'transactiondate', 'valuedate', 'datetime', 'transactiondatetime']);
  const descriptionIndex = find(['description', 'details', 'narration', 'remarks', 'transactiondetails', 'particulars']);
  const debitIndex = find(['debit', 'withdrawal', 'withdrawals', 'moneyout']);
  const creditIndex = find(['credit', 'deposit', 'deposits', 'moneyin']);
  const amountIndex = find(['amount', 'transactionamount', 'value']);
  const typeIndex = find(['type', 'transactiontype', 'drcr', 'direction']);
  const referenceIndex = find(['reference', 'referenceid', 'ref', 'transactionid', 'narrationid']);

  if (dateIndex < 0 || descriptionIndex < 0 || (amountIndex < 0 && debitIndex < 0 && creditIndex < 0)) {
    throw new Error('This statement format could not be mapped. Use a CSV with date, description, and amount or debit/credit columns.');
  }

  const rows: StatementTransaction[] = [];
  let rejectedRows = 0;
  let invalidDates = 0;
  let invalidAmounts = 0;
  for (const line of lines.slice(1)) {
    const values = splitRow(line);
    const date = parseDate(values[dateIndex] ?? '');
    const description = (values[descriptionIndex] ?? '').replace(/\s+/g, ' ').trim();
    const debit = debitIndex >= 0 ? Math.abs(parseAmount(values[debitIndex])) : 0;
    const credit = creditIndex >= 0 ? Math.abs(parseAmount(values[creditIndex])) : 0;
    const rawAmount = amountIndex >= 0 ? parseAmount(values[amountIndex]) : 0;
    const direction = (values[typeIndex] ?? '').toLowerCase();
    const amount = debit > 0 ? debit : credit > 0 ? credit : Math.abs(rawAmount);
    const type = debit > 0 || rawAmount < 0 || /^debit|^dr|withdraw|payment|purchase/.test(direction)
      ? 'expense'
      : credit > 0 || /^credit|^cr|deposit|income|salary/.test(direction)
        ? 'income'
        : 'expense';

    if (!date || !description || amount <= 0) {
      rejectedRows++;
      if (!date) invalidDates++;
      if (amount <= 0) invalidAmounts++;
      continue;
    }
    const referenceId = referenceIndex >= 0 ? values[referenceIndex]?.trim() : undefined;
    rows.push({
      date,
      amount,
      type,
      description,
      ...(referenceId ? { referenceId } : {}),
      categoryId: categoryFor(description)
    });
  }

  if (!rows.length) throw new Error(`No usable transactions were found (${rejectedRows} row(s) rejected; ${invalidDates} invalid date(s), ${invalidAmounts} invalid amount(s)). Check the statement date, description, and amount columns.`);
  return { rows, rejectedRows };
}

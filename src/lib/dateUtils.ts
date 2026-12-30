import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import type { TemporalContext } from '../types/finance';

export const LAGOS_ZONE = 'Africa/Lagos';

export function getLagosNow(now: Date = new Date(), skewThresholdYear?: number): TemporalContext {
  const nowIsoLagos = formatInTimeZone(now, LAGOS_ZONE, "yyyy-MM-dd'T'HH:mm:ssXXX");
  const currentYear = Number(formatInTimeZone(now, LAGOS_ZONE, 'yyyy'));
  const currentMonth = formatInTimeZone(now, LAGOS_ZONE, 'yyyy-MM');
  const month = Number(formatInTimeZone(now, LAGOS_ZONE, 'M'));
  const day = Number(formatInTimeZone(now, LAGOS_ZONE, 'd'));
  const lastDay = Number(formatInTimeZone(new Date(Date.UTC(currentYear, month, 0)), LAGOS_ZONE, 'd'));
  const daysLeftInMonth = Math.max(0, lastDay - day);
  const lastDayIso = `${currentYear}-12-31T23:59:59+01:00`;
  const endYear = fromZonedTime(lastDayIso, LAGOS_ZONE);
  const daysLeftInYear = Math.max(0, Math.ceil((endYear.getTime() - now.getTime()) / 86400000));
  const monthDay = `${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  const isYearEndTransitionWindow = monthDay >= '12-20' || monthDay <= '01-07';
  const phase = month === 12
    ? 'december_closeout_and_2027_prep'
    : month <= 7
      ? 'early_year_review'
      : 'active_year_tracking';
  const activeHistoricalYear = month === 1 ? currentYear - 1 : currentYear;
  const targetPlanningYear = month === 12 ? currentYear + 1 : currentYear;
  void skewThresholdYear;
  return { nowIsoLagos, nowUtcIso: now.toISOString(), timezone:LAGOS_ZONE, currentYear,
    currentMonth, daysLeftInMonth, daysLeftInYear, isYearEndTransitionWindow,
    activeHistoricalYear, targetPlanningYear, phase };
}

export function formatLagosDate(value:string|Date):string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return formatInTimeZone(date, LAGOS_ZONE, 'PP');
}
export function formatLagosDateTime(value:string|Date):string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return formatInTimeZone(date, LAGOS_ZONE, "eee, dd MMM yyyy | HH:mm:ss 'WAT'");
}
export function parseLagosDateTime(raw:string):Date {
  const normalized = raw.trim();
  const match = normalized.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (match) {
    const [,d,m,y,h='0',min='0',sec='0'] = match;
    return fromZonedTime(`${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}T${h.padStart(2,'0')}:${min.padStart(2,'0')}:${sec.padStart(2,'0')}`, LAGOS_ZONE);
  }
  return new Date(normalized);
}
export function detectClockSkew(now:Date=new Date(), minimumYear?:number):boolean {
  const minimum=minimumYear??getLagosNow(now).currentYear-1;
  return !Number.isFinite(now.getTime()) || Number(formatInTimeZone(now,LAGOS_ZONE,'yyyy')) < minimum;
}
export function classifyTransactionTiming(txDate:string, balanceAsOf:string) {
  const tx = new Date(txDate).getTime();
  const anchor = new Date(balanceAsOf).getTime();
  const isSameDayAsSnapshot = formatInTimeZone(txDate,LAGOS_ZONE,'yyyy-MM-dd') === formatInTimeZone(balanceAsOf,LAGOS_ZONE,'yyyy-MM-dd');
  const isHistoricalBaseline = Number.isFinite(tx) && Number.isFinite(anchor) && tx < anchor && !isSameDayAsSnapshot;
  return { isHistoricalBaseline, isSameDayAsSnapshot, affectsOpeningBalance: !isHistoricalBaseline };
}

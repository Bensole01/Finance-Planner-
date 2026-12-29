import { describe,it,expect } from 'vitest';
import { getLagosNow,detectClockSkew,classifyTransactionTiming } from '../src/lib/dateUtils';
describe('Lagos temporal engine',()=>{
 it('resolves late December to 2027 planning',()=>{const c=getLagosNow(new Date('2026-12-29T09:07:00Z'));expect(c.phase).toBe('december_closeout_and_2027_prep');expect(c.activeHistoricalYear).toBe(2026);expect(c.targetPlanningYear).toBe(2027)});
 it('rolls naturally on January 1',()=>{const c=getLagosNow(new Date('2026-12-31T23:00:00Z'));expect(c.phase).toBe('early_year_review')});
 it('keeps 2026 as the January 2027 transition baseline',()=>{const c=getLagosNow(new Date('2026-12-31T23:30:00Z'));expect(c.phase).toBe('early_year_review');expect(c.activeHistoricalYear).toBe(2026);expect(c.targetPlanningYear).toBe(2027)});
 it('detects skew and same-day snapshot',()=>{expect(detectClockSkew(new Date('2020-01-01T00:00:00Z'),2026)).toBe(true);expect(classifyTransactionTiming('2026-12-29T09:30:00+01:00','2026-12-29T10:00:00+01:00').isSameDayAsSnapshot).toBe(true)});
});

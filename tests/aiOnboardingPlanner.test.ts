import { describe, expect, it } from 'vitest';
import { buildDeterministicFallbackPlan } from '../src/lib/aiOnboardingPlanner';
import { getLagosNow } from '../src/lib/dateUtils';
import type { AppSettings, SpendingPatternProfile } from '../src/types/finance';

const settings: AppSettings = {
  currency: 'NGN', activeWorkspace: 'personal', includeArchivedWorkspaces: false, timezone: 'Africa/Lagos',
  onboardingState: 'in_progress', onboardingStep: 5, emergencyFundBuffer: 0, storeReceiptImages: true,
  enableLocalOcr: false, selectedModel: 'openrouter/free', inflationBenchmarkRate: 0.1,
  enableCloudSync: false, syncReceiptsToCloud: false
};

function profile(overrides: Partial<SpendingPatternProfile> = {}): SpendingPatternProfile {
  return {
    id: 'synthetic-profile', analysisYear: 2025, dataPeriodStart: '', dataPeriodEnd: '', monthsCovered: [],
    transactionCount: 0, monthlyIncomeAvg: 0, monthlyIncomeMedian: 0, monthlyExpenseAvg: 0,
    monthlyExpenseMedian: 0, netSavingsRatePct: 0, categoryMonthlyAverages: {}, dayOfWeekSpendShare: {},
    topPayees: [], recurringCandidates: [], inflowCadenceDays: [], outlierMonths: [], microFeeTotal: 0,
    h1MonthlyExpenseAvg: null, h2MonthlyExpenseAvg: null, personalCostDriftPct: null,
    generatedAt: 'synthetic', updatedAt: 'synthetic', ...overrides
  };
}

describe('deterministic onboarding plan', () => {
  it('does not invent budgets or goals when there is no history', () => {
    const plan = buildDeterministicFallbackPlan(profile(), getLagosNow(), settings, ['A priority']);
    expect(plan.proposedBudgets).toEqual([]);
    expect(plan.proposedGoals).toEqual([]);
    expect(plan.proposedEmergencyBuffer).toBe(0);
    expect(plan.rationaleSummary).toMatch(/no approved transaction history/i);
  });

  it('builds editable budget amounts only from observed categories', () => {
    const plan = buildDeterministicFallbackPlan(profile({
      transactionCount: 4, monthsCovered: ['2025-01', '2025-02'],
      monthlyExpenseAvg: 10000, categoryMonthlyAverages: { Food: 6000, Transport: 4000 }
    }), getLagosNow(), settings);

    expect(plan.proposedBudgets.map(budget => budget.name)).toEqual(['Food', 'Transport']);
    expect(plan.proposedBudgets[0]?.monthlyAmount).toBeCloseTo(6600);
    expect(plan.proposedBudgets[1]?.monthlyAmount).toBeCloseTo(4400);
    expect(plan.proposedGoals).toEqual([]);
  });
});

import { z } from 'zod';
import type { AppSettings, ProposedPlanDraft, SpendingPatternProfile, TemporalContext } from '../types/finance';
import { piiScrubber } from './piiScrubber';

const planSchema=z.object({
  id:z.string(),targetYear:z.number(),generatedAt:z.string(),generatedBy:z.enum(['ai_openrouter','deterministic_fallback']),
  status:z.enum(['draft','approved','discarded']),proposedBudgets:z.array(z.object({name:z.string(),monthlyAmount:z.number(),rationale:z.string(),inflationAdjusted:z.boolean()})),
  proposedBills:z.array(z.object({name:z.string(),amount:z.number(),estimatedDueDay:z.number(),category:z.string(),autoRenew:z.boolean()})),
  proposedGoals:z.array(z.object({name:z.string(),targetAmount:z.number(),monthlyContribution:z.number(),deadline:z.string(),adjustForInflation:z.boolean()})),
  proposedEmergencyBuffer:z.number(),rationaleSummary:z.string(),clarifyingQuestions:z.array(z.object({id:z.string(),question:z.string(),userAnswer:z.string().optional()}))
});
export function buildDeterministicFallbackPlan(profile:SpendingPatternProfile, temporal:TemporalContext, settings:AppSettings, priorities:string[]=[]):ProposedPlanDraft {
  const inflationMultiplier=1+settings.inflationBenchmarkRate;
  const proposedBudgets=Object.entries(profile.categoryMonthlyAverages)
    .filter(([,amount])=>Number.isFinite(amount)&&amount>0)
    .sort(([a],[b])=>a.localeCompare(b))
    .map(([name,amount])=>({
      name,
      monthlyAmount:amount*inflationMultiplier,
      rationale:`Based on observed ${name.toLowerCase()} spending, adjusted by the saved inflation assumption.`,
      inflationAdjusted:true
    }));
  const recurringBills=profile.recurringCandidates.filter(c=>c.confidence!=='low').slice(0,8)
    .map(c=>({name:c.label,amount:c.averageAmount,estimatedDueDay:c.estimatedDayOfMonth??1,category:'Utilities',autoRenew:true}));
  const historySummary=profile.transactionCount
    ? `Draft based on ${profile.transactionCount} transactions across ${profile.monthsCovered.length} month(s). Budget estimates use observed category averages and the saved inflation assumption.`
    : 'No approved transaction history is available, so no spending estimates or goals have been invented. Import or add activity to generate a data-based draft.';
  const priorityNote=priorities.length?' Selected priorities need target amounts and deadlines before they can become goals.':'';
  return {id:`plan-${temporal.targetPlanningYear}`,targetYear:temporal.targetPlanningYear,
    generatedAt:temporal.nowIsoLagos,generatedBy:'deterministic_fallback',status:'draft',
    proposedBudgets,
    proposedBills:recurringBills,
    proposedGoals:[],
    proposedEmergencyBuffer:profile.transactionCount?Math.max(profile.monthlyExpenseAvg*3,0):0,
    rationaleSummary:`${historySummary}${priorityNote}`,
    clarifyingQuestions:[{id:'irregular-income',question:'Do you expect any unusual income or expenses this planning year?'},{id:'fixed-bills',question:'Which repeating outflows should be treated as confirmed recurring bills?'}]};
}
export function validateProposedPlan(value:unknown){return planSchema.safeParse(value);}
export function prepareAiPayload(profile:SpendingPatternProfile, temporal:TemporalContext, settings:AppSettings, notes:string[]) {
  return piiScrubber(JSON.stringify({temporal,profile,roleBalances:{},priorities:[],notes}));
}

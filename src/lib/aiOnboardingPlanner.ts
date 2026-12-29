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
  const monthly=Math.max(0,profile.monthlyExpenseAvg*(1+settings.inflationBenchmarkRate));
  const budgetNames=['Essentials','Transport','Utilities','Personal'];
  const budgetTotal=monthly||1;
  const weights=[.4,.2,.2,.2];
  const targetDate=`${temporal.targetPlanningYear}-12-31T23:59:59+01:00`;
  return {id:`plan-${temporal.targetPlanningYear}`,targetYear:temporal.targetPlanningYear,
    generatedAt:temporal.nowIsoLagos,generatedBy:'deterministic_fallback',status:'draft',
    proposedBudgets:budgetNames.map((name,i)=>({name,monthlyAmount:budgetTotal*weights[i]!,rationale:`Based on local spending averages adjusted for the headline benchmark.`,inflationAdjusted:true})),
    proposedBills:profile.recurringCandidates.filter(c=>c.confidence!=='low').slice(0,8).map(c=>({name:c.label,amount:c.averageAmount,estimatedDueDay:c.estimatedDayOfMonth??1,category:'Utilities',autoRenew:true})),
    proposedGoals:priorities.filter(Boolean).slice(0,4).map((name,i)=>({name,targetAmount:Math.max(profile.monthlyExpenseAvg*3,10000)*(i+1),monthlyContribution:Math.max(profile.monthlyExpenseAvg*.05,1000),deadline:targetDate,adjustForInflation:true})),
    proposedEmergencyBuffer:Math.max(profile.monthlyExpenseAvg*3,0),rationaleSummary:'Local fallback plan based only on approved historical averages and editable macro settings.',
    clarifyingQuestions:[{id:'irregular-income',question:'Do you expect any unusual income or expenses this planning year?'},{id:'fixed-bills',question:'Which repeating outflows should be treated as confirmed recurring bills?'}]};
}
export function validateProposedPlan(value:unknown){return planSchema.safeParse(value);}
export function prepareAiPayload(profile:SpendingPatternProfile, temporal:TemporalContext, settings:AppSettings, notes:string[]) {
  return piiScrubber(JSON.stringify({temporal,profile,roleBalances:{},priorities:[],notes}));
}

import { useEffect,useState } from 'react';
import { GlassPanel } from '../ui/GlassPanel';
import { StepWelcomeAnchor } from './StepWelcomeAnchor';
import { StepMinimalProfile } from './StepMinimalProfile';
import { StepAccountBalances } from './StepAccountBalances';
import { StepUpload2026 } from './StepUpload2026';
import { StepPatternQuestions } from './StepPatternQuestions';
import { StepPlanReview } from './StepPlanReview';
import { useFinanceStore } from '../../store/useFinanceStore';
import { getLagosNow } from '../../lib/dateUtils';
import { analyzeSpendingPatterns } from '../../lib/patternAnalyzer';
import { buildDeterministicFallbackPlan } from '../../lib/aiOnboardingPlanner';
import type { Account,ProposedPlanDraft } from '../../types/finance';

export function OnboardingStudio(){
 const store=useFinanceStore();const [step,setStep]=useState(store.settings.onboardingStep||1);const [accounts,setAccounts]=useState<Account[]>([]);const [priorities,setPriorities]=useState<string[]>([]);
 const [plan,setPlan]=useState<ProposedPlanDraft>();useEffect(()=>{store.saveSettings({onboardingState:step===1?'not_started':'in_progress',onboardingStep:step})},[step]);
 const build=()=>{const temporal=getLagosNow();const profile=analyzeSpendingPatterns(store.transactions,temporal.activeHistoricalYear,temporal.nowIsoLagos);setPlan(buildDeterministicFallbackPlan(profile,temporal,store.settings,priorities));setStep(6)};
 return <div className="onboarding"><GlassPanel elevated className="onboarding-panel"><div className="segmented" aria-label={`Step ${step} of 6`}>{[1,2,3,4,5,6].map(n=><button key={n} disabled className={n===step?'active':''}>{n}</button>)}</div>
 {step===1&&<StepWelcomeAnchor onNext={()=>setStep(2)} />}
 {step===2&&<StepMinimalProfile onBack={()=>setStep(1)} onNext={v=>{setPriorities(v.priorities);setStep(3)}} />}
 {step===3&&<StepAccountBalances onBack={()=>setStep(2)} onNext={v=>{setAccounts(v);setStep(4)}} />}
 {step===4&&<StepUpload2026 onBack={()=>setStep(3)} onNext={()=>setStep(5)} />}
 {step===5&&<StepPatternQuestions onBack={()=>setStep(4)} onNext={()=>build()} />}
 {step===6&&plan&&<StepPlanReview plan={plan} onPlanChange={setPlan} onBack={()=>setStep(5)} onApprove={async()=>{const now=new Date().toISOString();const temporal=getLagosNow();await store.activatePlan({accounts,bills:[],budgetCategories:plan.proposedBudgets.map(b=>({id:crypto.randomUUID(),workspaceId:'personal',name:b.name,allocatedAmount:b.monthlyAmount,spentAmount:0,month:temporal.currentMonth,inflationAdjustedFrom2026:b.inflationAdjusted,createdAt:now,updatedAt:now})),goals:plan.proposedGoals.map(g=>({id:crypto.randomUUID(),workspaceId:'personal',name:g.name,targetAmount:g.targetAmount,currentAmount:0,deadline:g.deadline,monthlyContribution:g.monthlyContribution,adjustForInflation:g.adjustForInflation,createdAt:now,updatedAt:now})),incomeSources:[],transactions:store.transactions,settings:{onboardingState:'completed',onboardingStep:6,onboardingCompletedAt:temporal.nowUtcIso,planYear:temporal.targetPlanningYear}})}} />}
 </GlassPanel></div>
}

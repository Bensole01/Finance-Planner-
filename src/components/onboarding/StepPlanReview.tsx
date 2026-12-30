import type { ProposedPlanDraft } from '../../types/finance';
import { Button } from '../ui/Button';
export function StepPlanReview({plan,onPlanChange,onBack,onApprove}:{plan:ProposedPlanDraft;onPlanChange:(plan:ProposedPlanDraft)=>void;onBack:()=>void;onApprove:()=>void}){
 return <div><h2>Review plan</h2><p className="step-copy">{plan.rationaleSummary}</p>
  {plan.proposedBudgets.length?<>
   <h3>Monthly budgets</h3>
   {plan.proposedBudgets.map((budget,index)=><label className="form-field inset plan-budget-row" key={budget.name}><span>{budget.name}</span><span className="currency">₦</span><input aria-label={`${budget.name} monthly budget`} type="number" min="0" step="100" value={Math.round(budget.monthlyAmount)} onChange={event=>onPlanChange({...plan,proposedBudgets:plan.proposedBudgets.map((item,i)=>i===index?{...item,monthlyAmount:Math.max(0,Number(event.target.value)||0)}:item)})}/></label>)}
  </>:<p className="step-copy">There are no budget estimates yet. You can activate an empty planner and add a budget when you have enough activity to set one.</p>}
  {plan.proposedBills.length>0&&<><h3>Recurring items to confirm later</h3>{plan.proposedBills.map(bill=><p key={bill.name}>{bill.name} · <span className="currency">₦{Math.round(bill.amount).toLocaleString()}</span></p>)}</>}
  {plan.proposedGoals.length>0&&<h3>Goals</h3>}
  <div className="step-actions"><Button variant="ghost" onClick={onBack}>Back</Button><Button onClick={onApprove}>Approve & Activate My Plan</Button></div>
 </div>
}

import { formatInTimeZone } from 'date-fns-tz';
import type { Account, Bill, BudgetCategory, Debt, Goal, Transaction } from '../types/finance';
import { LAGOS_ZONE } from './dateUtils';

export interface PlannerChatContext {
  month: string;
  availableCash: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  budgetRemaining: number;
  openBills: number;
  goalRemaining: number;
  debtRemaining: number;
  accountCount: number;
  budgetCount: number;
  goalCount: number;
  transactionCount: number;
}

export function createPlannerChatContext(data: {
  month: string;
  accounts: Account[];
  transactions: Transaction[];
  budgets: BudgetCategory[];
  bills: Bill[];
  goals: Goal[];
  debts: Debt[];
}): PlannerChatContext {
  const transactions = data.transactions.filter(transaction =>
    !transaction.deletedAt &&
    !transaction.isHistoricalBaseline &&
    formatInTimeZone(transaction.date, LAGOS_ZONE, 'yyyy-MM') === data.month
  );
  return {
    month: data.month,
    availableCash: data.accounts.filter(account => !account.deletedAt && account.includeInSafeToSpend)
      .reduce((total, account) => total + account.balance, 0),
    monthlyIncome: transactions.filter(transaction => transaction.type === 'income')
      .reduce((total, transaction) => total + transaction.amount, 0),
    monthlyExpenses: transactions.filter(transaction => transaction.type === 'expense')
      .reduce((total, transaction) => total + transaction.amount + (transaction.feeAmount ?? 0), 0),
    budgetRemaining: data.budgets.filter(budget => !budget.deletedAt)
      .reduce((total, budget) => total + budget.allocatedAmount - budget.spentAmount, 0),
    openBills: data.bills.filter(bill => !bill.deletedAt && !bill.isPaid)
      .reduce((total, bill) => total + bill.amount, 0),
    goalRemaining: data.goals.filter(goal => !goal.deletedAt)
      .reduce((total, goal) => total + Math.max(0, goal.targetAmount - goal.currentAmount), 0),
    debtRemaining: data.debts.filter(debt => !debt.deletedAt)
      .reduce((total, debt) => total + debt.principalRemaining, 0),
    accountCount: data.accounts.filter(account => !account.deletedAt).length,
    budgetCount: data.budgets.filter(budget => !budget.deletedAt).length,
    goalCount: data.goals.filter(goal => !goal.deletedAt).length,
    transactionCount: transactions.length
  };
}

export function formatPlannerChatContext(context: PlannerChatContext): string {
  const money = (amount: number) => `NGN ${Math.round(amount).toLocaleString('en-NG')}`;
  return [
    `Local planner snapshot for ${context.month} (Africa/Lagos):`,
    `Available cash across included accounts: ${money(context.availableCash)}.`,
    `Income recorded this month: ${money(context.monthlyIncome)}.`,
    `Expenses recorded this month: ${money(context.monthlyExpenses)}.`,
    `Budget envelopes: ${context.budgetCount}; remaining allocated budget: ${money(context.budgetRemaining)}.`,
    `Unpaid bills recorded: ${money(context.openBills)}.`,
    `Goals: ${context.goalCount}; remaining goal targets: ${money(context.goalRemaining)}.`,
    `Debt principal recorded: ${money(context.debtRemaining)}.`,
    `Accounts: ${context.accountCount}; transactions recorded this month: ${context.transactionCount}.`,
    'This snapshot excludes account names, transaction descriptions, payees, and identifiers. Values are descriptive context, not a safe-to-spend calculation.'
  ].join('\n');
}

export function buildOfflineChatReply(message: string, context: PlannerChatContext): string {
  const question = message.toLowerCase();
  const money = (amount: number) => `₦${Math.round(amount).toLocaleString('en-NG')}`;
  if (!context.accountCount && !context.budgetCount && !context.transactionCount) {
    return 'Your planner is still empty, so I do not have personal finance data to summarize. Add your real starting balances and planning details first; I can help you decide what to enter, but I will never create or change financial records for you.';
  }
  if (/budget|spend category|envelope/.test(question)) {
    return context.budgetCount
      ? `You have ${context.budgetCount} budget envelope${context.budgetCount === 1 ? '' : 's'} with ${money(context.budgetRemaining)} remaining in total. I can help you review a category or draft a change for you to enter.`
      : 'There are no budget envelopes yet. Open Budgets to add your own categories and amounts; I can help you think through a draft, but it will not be applied automatically.';
  }
  if (/goal|save for|saving/.test(question)) {
    return context.goalCount
      ? `You have ${context.goalCount} goal${context.goalCount === 1 ? '' : 's'} with ${money(context.goalRemaining)} remaining across their targets. I can help compare priorities or outline a draft contribution.`
      : 'There are no savings goals yet. Open Goals to set a target that fits your priorities; I can help you prepare a draft without activating it.';
  }
  if (/bill|debt|owe/.test(question)) {
    return `The planner currently records ${money(context.openBills)} in unpaid bills and ${money(context.debtRemaining)} in debt principal. These totals are not a payment recommendation; review Bills or Debts for details.`;
  }
  if (/cash|balance|spend|safe/.test(question)) {
    return `The planner shows ${money(context.availableCash)} available cash, ${money(context.monthlyIncome)} in recorded income, and ${money(context.monthlyExpenses)} in recorded expenses this month. Available cash is not a safe-to-spend figure because bill timing and other commitments may need review.`;
  }
  return 'I can help explain your planner, review budgets, bills, debts, goals, or outline a setup draft. Offline mode only uses deterministic summaries of the data already saved on this device.';
}

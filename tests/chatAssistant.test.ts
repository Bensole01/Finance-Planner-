import { describe, expect, it } from 'vitest';
import { buildOfflineChatReply, createPlannerChatContext, formatPlannerChatContext } from '../src/lib/chatAssistant';
import { syntheticAccount, transaction } from './fixtures/syntheticTransactions';

describe('planner chat context', () => {
  it('uses deterministic totals and omits transaction details from the model context', () => {
    const context = createPlannerChatContext({
      month: '2026-12',
      accounts: [syntheticAccount],
      transactions: [
        transaction({ amount: 1250, feeAmount: 50 }),
        transaction({ id: 'income', type: 'income', amount: 9000 }),
        transaction({ id: 'old', date: '2026-11-30T10:00:00-05:00', amount: 8000 }),
        transaction({ id: 'baseline', isHistoricalBaseline: true, amount: 5000 })
      ],
      budgets: [{ id: 'budget', workspaceId: 'personal', name: 'Synthetic', allocatedAmount: 5000, spentAmount: 1200, month: '2026-12', createdAt: '', updatedAt: '' }],
      bills: [{ id: 'bill', workspaceId: 'personal', name: 'Synthetic', amount: 300, dueDate: '2026-12-31', isPaid: false, category: 'Utilities', autoRenew: false, createdAt: '', updatedAt: '' }],
      goals: [],
      debts: []
    });

    expect(context.monthlyIncome).toBe(9000);
    expect(context.monthlyExpenses).toBe(1300);
    expect(context.budgetRemaining).toBe(3800);
    expect(context.openBills).toBe(300);
    expect(formatPlannerChatContext(context)).not.toContain('Synthetic purchase');
    expect(formatPlannerChatContext(context)).toContain('not a safe-to-spend calculation');
  });

  it('gives a deterministic, non-mutating setup answer when the planner is empty', () => {
    const context = createPlannerChatContext({
      month: '2026-12',
      accounts: [],
      transactions: [],
      budgets: [],
      bills: [],
      goals: [],
      debts: []
    });

    expect(buildOfflineChatReply('Help me set up my planner', context)).toContain('planner is still empty');
    expect(buildOfflineChatReply('Help me set up my planner', context)).toContain('never create or change financial records');
  });
});

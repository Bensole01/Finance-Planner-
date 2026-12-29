export type WorkspaceId = string;
export interface Workspace {
  id: WorkspaceId; label: string; isPrimary: boolean; isArchived: boolean;
  createdAt: string; updatedAt: string; deletedAt?: string | null;
}
export type AccountRole = 'spending' | 'savings' | 'investment';
export type AccountProvider = 'opay'|'palmpay'|'moniepoint'|'kuda'|'sterling'|'gtbank'|'access'|'zenith'|'firstbank'|'uba'|'cowrywise'|'cash'|'other';
export type SyncStatus = 'pending'|'synced'|'conflict';
export type OnboardingState = 'not_started'|'in_progress'|'completed';
export interface TemporalContext {
  nowIsoLagos: string; nowUtcIso: string; timezone: 'Africa/Lagos'; currentYear: number;
  currentMonth: string; daysLeftInMonth: number; daysLeftInYear: number;
  isYearEndTransitionWindow: boolean; activeHistoricalYear: number; targetPlanningYear: number;
  phase: 'december_closeout_and_2027_prep'|'early_year_review'|'active_year_tracking';
}
export interface Account {
  id: string; userId?: string; workspaceId: WorkspaceId; name: string; balance: number;
  openingBalance: number; balanceAsOf: string; type:'bank'|'mobile_money'|'cash'|'investment';
  accountRole: AccountRole; provider:AccountProvider; includeInSafeToSpend:boolean; subTags?:string[];
  createdAt:string; updatedAt:string; deletedAt?:string|null; syncStatus?:SyncStatus;
}
export interface IncomeSource {
  id:string; userId?:string; workspaceId:WorkspaceId; name:string; amount:number;
  frequency:'monthly'|'biweekly'|'irregular'; nextPayday:string; isPrimaryPaydayAnchor?:boolean;
  isConfirmed?:boolean; createdAt:string; updatedAt:string; deletedAt?:string|null; syncStatus?:SyncStatus;
}
export interface Bill {
  id:string; userId?:string; workspaceId:WorkspaceId; name:string; amount:number; dueDate:string;
  isPaid:boolean; category:string; autoRenew:boolean; detectedFromHistory?:boolean;
  createdAt:string; updatedAt:string; deletedAt?:string|null; syncStatus?:SyncStatus;
}
export interface BudgetCategory {
  id:string; userId?:string; workspaceId:WorkspaceId; name:string; allocatedAmount:number;
  spentAmount:number; month:string; inflationAdjustedFrom2026?:boolean;
  createdAt:string; updatedAt:string; deletedAt?:string|null; syncStatus?:SyncStatus;
}
export interface Goal {
  id:string; userId?:string; workspaceId:WorkspaceId; name:string; targetAmount:number;
  currentAmount:number; deadline:string; monthlyContribution:number; adjustForInflation?:boolean;
  linkedAccountId?:string; createdAt:string; updatedAt:string; deletedAt?:string|null; syncStatus?:SyncStatus;
}
export interface Debt {
  id:string; userId?:string; workspaceId:WorkspaceId; name:string; principalRemaining:number;
  annualInterestRate:number; minimumMonthlyPayment:number; createdAt:string; updatedAt:string;
  deletedAt?:string|null; syncStatus?:SyncStatus;
}
export type TransactionType='income'|'expense'|'transfer';
export type TransactionSource='manual'|'quick_add'|'receipt_import'|'alert_paste'|'csv_import'|'pdf_statement'|'bill_payment'|'goal_deposit';
export type PaymentChannel='bank_transfer'|'card'|'cash'|'ussd'|'mobile_wallet'|'direct_debit';
export interface Transaction {
  id:string; userId?:string; workspaceId:WorkspaceId; accountId:string; type:TransactionType;
  toAccountId?:string; categoryId:string; amount:number; feeAmount?:number; date:string;
  importedAt?:string; isHistoricalBaseline?:boolean; affectsOpeningBalance?:boolean;
  description:string; payeeOrSender?:string; paymentChannel?:PaymentChannel; source:TransactionSource;
  referenceId?:string; receiptId?:string; matchedIncomeSourceId?:string; tags?:string[]; notes?:string;
  isRecurring:boolean; createdAt:string; updatedAt:string; deletedAt?:string|null; syncStatus?:SyncStatus;
}
export interface DataBundle {
  id:string; userId?:string; network:'MTN'|'Airtel'|'Glo'|'9mobile'; bundleName:string;
  totalVolumeMB:number; remainingVolumeMB:number; purchaseCostNGN:number; purchaseDate:string;
  expiryDate:string; isRouterPlan:boolean; linkedBudgetCategoryId?:string;
  createdAt:string; updatedAt:string; deletedAt?:string|null;
}
export interface RecurringCandidate {
  label:string; averageAmount:number; frequency:'weekly'|'monthly'|'irregular';
  estimatedDayOfMonth?:number; occurrences:number; lastSeenDate:string;
  confidence:'high'|'medium'|'low';
}
export interface SpendingPatternProfile {
  id:string; userId?:string; analysisYear:number; dataPeriodStart:string; dataPeriodEnd:string;
  monthsCovered:string[]; transactionCount:number; monthlyIncomeAvg:number; monthlyIncomeMedian:number;
  monthlyExpenseAvg:number; monthlyExpenseMedian:number; netSavingsRatePct:number;
  categoryMonthlyAverages:Record<string,number>;
  dayOfWeekSpendShare:Record<string,number>; topPayees:{name:string;totalAmount:number;count:number}[];
  recurringCandidates:RecurringCandidate[]; inflowCadenceDays:number[];
  outlierMonths:{month:string;expenseTotal:number;reasonHint:string}[]; microFeeTotal:number;
  h1MonthlyExpenseAvg:number|null; h2MonthlyExpenseAvg:number|null; personalCostDriftPct:number|null;
  generatedAt:string; updatedAt:string;
}
export interface PatternMemoryNote {
  id:string; userId?:string; note:string; tag:'anomaly'|'habit'|'bill_rule'|'goal_preference'|'income_note';
  createdAt:string; updatedAt:string; deletedAt?:string|null;
}
export interface ProposedPlanDraft {
  id:string; targetYear:number; generatedAt:string; generatedBy:'ai_openrouter'|'deterministic_fallback';
  status:'draft'|'approved'|'discarded';
  proposedBudgets:{name:string;monthlyAmount:number;rationale:string;inflationAdjusted:boolean}[];
  proposedBills:{name:string;amount:number;estimatedDueDay:number;category:string;autoRenew:boolean}[];
  proposedGoals:{name:string;targetAmount:number;monthlyContribution:number;deadline:string;adjustForInflation:boolean}[];
  proposedEmergencyBuffer:number; rationaleSummary:string;
  clarifyingQuestions:{id:string;question:string;userAnswer?:string}[];
}
export interface SyncQueueItem {
  id:string; entityType:'workspace'|'account'|'income_source'|'bill'|'budget_category'|'goal'|'debt'|'transaction'|'data_bundle'|'spending_pattern_profile'|'pattern_memory_note'|'settings';
  entityId:string; operation:'upsert'|'soft_delete'; payload:Record<string,unknown>;
  clientUpdatedAt:string; retryCount:number; error?:string;
}
export interface AppSettings {
  displayName?:string; currency:'NGN'; activeWorkspace:WorkspaceId;
  includeArchivedWorkspaces:boolean; timezone:'Africa/Lagos'; onboardingState:OnboardingState;
  onboardingStep:number; onboardingCompletedAt?:string; planYear?:number; emergencyFundBuffer:number;
  reducedTransparency?:boolean; storeReceiptImages:boolean; enableLocalOcr:boolean;
  openRouterApiKey?:string; selectedModel:string; inflationBenchmarkRate:number;
  lastRolloverPaydayKey?:string; enableCloudSync:boolean; supabaseUrl?:string; supabaseAnonKey?:string;
  lastSyncedAt?:string; syncReceiptsToCloud:boolean;
}
export interface BackupEnvelope {
  schemaVersion:'3.0'; appVersion:string; exportedAt:string; lastSyncedCursor?:string;
  data:{ workspaces:Workspace[]; accounts:Account[]; incomeSources:IncomeSource[]; bills:Bill[];
    budgetCategories:BudgetCategory[]; goals:Goal[]; debts:Debt[]; transactions:Transaction[];
    dataBundles:DataBundle[]; spendingPatternProfiles:SpendingPatternProfile[];
    patternMemoryNotes:PatternMemoryNote[]; settings:Partial<AppSettings>;
  };
}
export interface ReceiptAttachment {
  id:string; workspaceId:WorkspaceId; transactionId?:string; fileName:string; mimeType:string;
  sizeBytes:number; compressedBlob?:Blob; extractedRawText?:string;
  extractionMethod:'none'|'pdf_text'|'ocr_local'|'alert_paste'|'csv_import'|'ai_openrouter'; createdAt:string;
}
export interface ParsedTransactionDraft {
  id:string; status:'pending'|'approved'|'discarded'; suggestedType:TransactionType; amount:number|null;
  date:string|null; payeeOrSender?:string; suggestedCategory?:string; suggestedAccountId?:string;
  referenceId?:string; rawText:string; confidence:'high'|'medium'|'low';
  duplicateOfTransactionId?:string; isHistoricalBeforeBalanceSnapshot?:boolean;
  affectsOpeningBalance?:boolean; receiptId?:string; lineItems?:{label:string;amount:number}[];
}

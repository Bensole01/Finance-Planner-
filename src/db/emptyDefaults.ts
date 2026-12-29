import type { AppSettings, Workspace } from '../types/finance';

export const emptyDefaults = {
  workspaces:[{id:'personal',label:'Personal',isPrimary:true,isArchived:false,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}] as Workspace[],
  accounts:[],incomeSources:[],bills:[],budgetCategories:[],goals:[],debts:[],transactions:[],dataBundles:[],
  settings:{timezone:'Africa/Lagos',currency:'NGN',activeWorkspace:'personal',includeArchivedWorkspaces:false,
    onboardingState:'not_started',onboardingStep:1,emergencyFundBuffer:0,reducedTransparency:false,
    storeReceiptImages:true,enableLocalOcr:false,selectedModel:'openrouter/free',inflationBenchmarkRate:.1392,
    enableCloudSync:false,syncReceiptsToCloud:false} as AppSettings,
};

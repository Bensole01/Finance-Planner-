import type { SpendingPatternProfile, Transaction, RecurringCandidate } from '../types/finance';

function median(values:number[]) {
  if(!values.length)return 0;
  const s=[...values].sort((a,b)=>a-b), m=Math.floor(s.length/2);
  return s.length%2?s[m]!:(s[m-1]!+s[m]!)/2;
}
function monthKey(date:string){return date.slice(0,7);}
function normalizePayee(name:string){return name.toLowerCase().replace(/[^a-z0-9]/g,'').trim();}

export function analyzeSpendingPatterns(transactions:Transaction[], analysisYear:number, generatedAt:string):SpendingPatternProfile {
  const rows=transactions.filter(t=>!t.deletedAt&&t.date.slice(0,4)===String(analysisYear)&&!t.isRecurring);
  const sorted=[...rows].sort((a,b)=>new Date(a.date).getTime()-new Date(b.date).getTime());
  const months=[...new Set(sorted.map(t=>monthKey(t.date)))];
  const incomeByMonth:Record<string,number[]>={}, expenseByMonth:Record<string,number[]>={}, categories:Record<string,number>={}, payees:Record<string,{name:string;amount:number;count:number}>={};
  const weekShare:Record<string,number>={Mon:0,Tue:0,Wed:0,Thu:0,Fri:0,Sat:0,Sun:0};
  let expenseTotal=0,incomeTotal=0,microFeeTotal=0;
  for(const tx of sorted){
    const month=monthKey(tx.date);
    if(tx.type==='income'){incomeByMonth[month]??=[];incomeByMonth[month]!.push(tx.amount);incomeTotal+=tx.amount;}
    if(tx.type==='expense'){
      expenseByMonth[month]??=[];const total=tx.amount+(tx.feeAmount??0);expenseByMonth[month]!.push(total);expenseTotal+=total;
      categories[tx.categoryId]=(categories[tx.categoryId]??0)+total;
      const payee=tx.payeeOrSender??tx.description;const key=normalizePayee(payee)||'misc';
      payees[key]??={name:payee,amount:0,count:0};payees[key]!.amount+=total;payees[key]!.count++;
      const day=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(tx.date).getUTCDay()] as string;
      weekShare[day]=(weekShare[day]??0)+total;
      const text=`${tx.description} ${tx.notes??''}`.toLowerCase();
      if(/stamp duty|sms fee|transaction fee|alert fee/.test(text)||tx.amount===50||tx.amount===6||tx.amount===4)microFeeTotal+=tx.amount+(tx.feeAmount??0);
    }
  }
  const incomeValues=Object.values(incomeByMonth).flat();const expenseValues=Object.values(expenseByMonth).flat();
  const categoryMonthlyAverages=Object.fromEntries(Object.entries(categories).map(([k,v])=>[k,v/Math.max(1,months.length)]));
  const weekTotal=Object.values(weekShare).reduce((a,b)=>a+b,0);
  const dayOfWeekSpendShare=Object.fromEntries(Object.entries(weekShare).map(([k,v])=>[k,weekTotal?v/weekTotal*100:0]));
  const recurringMap=new Map<string,Transaction[]>();
  for(const tx of sorted.filter(t=>t.type==='expense')){
    const key=normalizePayee(tx.payeeOrSender??tx.description)||'misc';
    recurringMap.set(key,[...(recurringMap.get(key)??[]),tx]);
  }
  const recurringCandidates:RecurringCandidate[]=[];
  for(const [key,items] of recurringMap){
    if(items.length<2)continue;
    const avg=items.reduce((n,t)=>n+t.amount,0)/items.length;
    const diffs=items.slice(1).map((t,i)=>new Date(t.date).getTime()-new Date(items[i]!.date).getTime());
    const avgDays=diffs.length?diffs.reduce((a,b)=>a+b,0)/diffs.length/86400000:0;
    recurringCandidates.push({label:items[0]!.payeeOrSender??items[0]!.description,averageAmount:avg,
      frequency:avgDays>=25&&avgDays<=35?'monthly':avgDays>=5&&avgDays<=9?'weekly':'irregular',
      estimatedDayOfMonth:new Date(items[items.length-1]!.date).getUTCDate(),occurrences:items.length,
      lastSeenDate:items[items.length-1]!.date,confidence:items.length>=4?'high':items.length>=3?'medium':'low'});
  }
  const monthExpense=(m:string)=>expenseByMonth[m]?.reduce((a,b)=>a+b,0)??0;
  const h1=months.filter(m=>Number(m.slice(5))<=6).map(monthExpense);
  const h2=months.filter(m=>Number(m.slice(5))>=7).map(monthExpense);
  const h1Avg=h1.length?h1.reduce((a,b)=>a+b,0)/h1.length:null;
  const h2Avg=h2.length?h2.reduce((a,b)=>a+b,0)/h2.length:null;
  const monthlyExpenseAll=months.map(monthExpense);
  const outlierMonths=monthlyExpenseAll.length?monthlyExpenseAll.map((v,i)=>({month:months[i]!,expenseTotal:v,reasonHint:''}))
    .filter(x=>monthlyExpenseAll.length&&x.expenseTotal>median(monthlyExpenseAll)*1.35).map(x=>({...x,reasonHint:'Above typical monthly expense range'})):[];
  const inflowCadenceDays=sorted.filter(t=>t.type==='income').map(t=>new Date(t.date).getUTCDate());
  const incomeMonths=Object.values(incomeByMonth).map(v=>v.reduce((a,b)=>a+b,0));
  const expenseMonths=monthlyExpenseAll;
  const monthlyIncomeAvg=incomeMonths.length?incomeMonths.reduce((a,b)=>a+b,0)/incomeMonths.length:0;
  const monthlyExpenseAvg=expenseMonths.length?expenseMonths.reduce((a,b)=>a+b,0)/expenseMonths.length:0;
  return {id:`profile-${analysisYear}`,analysisYear,dataPeriodStart:sorted[0]?.date??'',dataPeriodEnd:sorted.at(-1)?.date??'',
    monthsCovered:months,transactionCount:sorted.length,monthlyIncomeAvg,monthlyIncomeMedian:median(incomeMonths),
    monthlyExpenseAvg,monthlyExpenseMedian:median(expenseMonths),netSavingsRatePct:incomeTotal?((incomeTotal-expenseTotal)/incomeTotal)*100:0,
    categoryMonthlyAverages,dayOfWeekSpendShare,topPayees:Object.values(payees).sort((a,b)=>b.amount-a.amount).slice(0,10).map(p=>({name:p.name,totalAmount:p.amount,count:p.count})),
    recurringCandidates,inflowCadenceDays,outlierMonths,microFeeTotal,h1MonthlyExpenseAvg:h1Avg,h2MonthlyExpenseAvg:h2Avg,
    personalCostDriftPct:h1Avg&&h2Avg?(h2Avg/h1Avg-1)*100:null,generatedAt,updatedAt:new Date().toISOString()};
}

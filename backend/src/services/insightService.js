import { prisma } from '../config/prisma.js';

export const generateSpendingInsights = async (userId) => {
  const now = new Date();
  const currStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const currEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

  const [currTx, prevTx, budgets, recurring] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId, date: { gte: currStart, lte: currEnd } },
      include: { category: true },
    }),
    prisma.transaction.findMany({
      where: { userId, date: { gte: prevStart, lte: prevEnd } },
      include: { category: true },
    }),
    prisma.budget.findMany({
      where: { userId, month: now.getMonth() + 1, year: now.getFullYear() },
      include: { category: true },
    }),
    prisma.recurringRule.findMany({
      where: { userId, active: true, type: 'EXPENSE' },
    }),
  ]);

  const sumBy = (list, type) =>
    list.filter((t) => t.type === type).reduce((s, t) => s + Number(t.amount), 0);

  const currIncome = sumBy(currTx, 'INCOME');
  const currExpense = sumBy(currTx, 'EXPENSE');
  const prevExpense = sumBy(prevTx, 'EXPENSE');
  const balance = currIncome - currExpense;
  const savingsRate = currIncome > 0 ? Math.round((balance / currIncome) * 100) : 0;

  const catTotals = {};
  currTx
    .filter((t) => t.type === 'EXPENSE')
    .forEach((t) => {
      catTotals[t.category.name] = (catTotals[t.category.name] || 0) + Number(t.amount);
    });

  const insights = [];

  // 1. Budget overruns & near-limits
  for (const b of budgets) {
    const spent = catTotals[b.category.name] || 0;
    const limit = Number(b.limitAmount);
    const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    if (pct >= 90) {
      insights.push({
        id: `budget-${b.id}`,
        severity: pct >= 100 ? 'critical' : 'warning',
        category: b.category.name,
        title: pct >= 100 ? `${b.category.name} exceeded monthly cap` : `${b.category.name} nearing monthly limit`,
        message: `You've spent ${pct}% of your $${limit.toFixed(0)} ${b.category.name} budget ($${spent.toFixed(2)}). Consider pausing discretionary purchases here until next month.`,
        potentialSavings: Number(Math.max(0, spent - limit * 0.85).toFixed(2)),
      });
    }
  }

  // 2. Month-over-month expense change
  if (prevExpense > 0) {
    const deltaPct = Math.round(((currExpense - prevExpense) / prevExpense) * 100);
    insights.push({
      id: 'mom-trend',
      severity: deltaPct > 10 ? 'warning' : 'positive',
      category: 'Overall',
      title:
        deltaPct <= 0
          ? `Spending down ${Math.abs(deltaPct)}% vs last month`
          : `Spending up ${deltaPct}% vs last month`,
      message:
        deltaPct <= 0
          ? `Great discipline! Current monthly expenses ($${currExpense.toFixed(2)}) are lower than last month ($${prevExpense.toFixed(2)}).`
          : `Expenses rose from $${prevExpense.toFixed(2)} last month to $${currExpense.toFixed(2)}. Review your top category to keep your target savings rate.`,
      potentialSavings: deltaPct > 0 ? Number((currExpense - prevExpense).toFixed(2)) : 0,
    });
  }

  // 3. Savings rate insight
  insights.push({
    id: 'savings-rate',
    severity: savingsRate >= 30 ? 'positive' : savingsRate >= 15 ? 'info' : 'warning',
    category: 'Savings',
    title: savingsRate >= 30 ? `Strong ${savingsRate}% savings rate` : `Current savings rate is ${savingsRate}%`,
    message:
      savingsRate >= 30
        ? `At this pace, you are projected to save $${(Math.max(0, balance) * 12).toFixed(0)} over the next 12 months.`
        : `Aiming for the 50/30/20 rule? Cutting discretionary categories by ~$${Math.max(50, Math.round(currExpense * 0.1))} moves you closer to a 30% savings goal.`,
    potentialSavings: savingsRate < 30 ? Number((currExpense * 0.1).toFixed(2)) : 0,
  });

  // 4. Recurring obligations
  const monthlyRecurring = recurring.reduce((sum, r) => {
    const amt = Number(r.amount);
    if (r.frequency === 'WEEKLY') return sum + amt * 4.33;
    if (r.frequency === 'YEARLY') return sum + amt / 12;
    return sum + amt;
  }, 0);

  if (monthlyRecurring > 0) {
    insights.push({
      id: 'recurring-audit',
      severity: 'info',
      category: 'Recurring',
      title: `${recurring.length} active recurring bills (~$${monthlyRecurring.toFixed(0)}/mo)`,
      message: `Fixed recurring commitments account for ${currIncome > 0 ? Math.round((monthlyRecurring / currIncome) * 100) : 0}% of your monthly income. Auditing unused subscriptions annually saves 10–15% on average.`,
      potentialSavings: Number((monthlyRecurring * 0.1).toFixed(2)),
    });
  }

  // 5. Top spending category
  const sortedCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
  if (sortedCats.length > 0) {
    const [topCat, topVal] = sortedCats[0];
    const share = currExpense > 0 ? Math.round((topVal / currExpense) * 100) : 0;
    insights.push({
      id: 'top-cat',
      severity: 'info',
      category: topCat,
      title: `${topCat} is your #1 expense (${share}% of spend)`,
      message: `You spent $${topVal.toFixed(2)} on ${topCat} this month. Track weekly caps here for the biggest impact on cash flow.`,
      potentialSavings: 0,
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    metrics: {
      income: currIncome,
      expense: currExpense,
      balance,
      savingsRate,
      projectedAnnualSavings: Math.max(0, balance) * 12,
      monthlyRecurring: Number(monthlyRecurring.toFixed(2)),
    },
    insights,
  };
};

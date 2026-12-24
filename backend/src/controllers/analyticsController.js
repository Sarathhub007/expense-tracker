import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSummary = asyncHandler(async (req, res) => {
  const now = new Date();
  const month = Number(req.query.month) || now.getMonth() + 1;
  const year = Number(req.query.year) || now.getFullYear();

  const currStart = new Date(year, month - 1, 1);
  const currEnd = new Date(year, month, 0, 23, 59, 59, 999);
  const trendStart = new Date(year, month - 6, 1);

  const [currTx, prevTx, trendTx, budgets, recentTx] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId: req.user.id, date: { gte: currStart, lte: currEnd } },
      include: { category: true },
    }),
    prisma.transaction.findMany({
      where: {
        userId: req.user.id,
        date: {
          gte: new Date(year, month - 2, 1),
          lte: new Date(year, month - 1, 0, 23, 59, 59, 999),
        },
      },
    }),
    prisma.transaction.findMany({
      where: { userId: req.user.id, date: { gte: trendStart, lte: currEnd } },
    }),
    prisma.budget.findMany({
      where: { userId: req.user.id, month, year },
    }),
    prisma.transaction.findMany({
      where: { userId: req.user.id },
      include: { category: true },
      orderBy: { date: 'desc' },
      take: 6,
    }),
  ]);

  const sumType = (list, type) =>
    list.filter((t) => t.type === type).reduce((s, t) => s + Number(t.amount), 0);

  const income = sumType(currTx, 'INCOME');
  const expense = sumType(currTx, 'EXPENSE');
  const balance = income - expense;
  const prevIncome = sumType(prevTx, 'INCOME');
  const prevExpense = sumType(prevTx, 'EXPENSE');

  const pctChange = (curr, prev) => {
    if (prev <= 0) return curr > 0 ? 100 : 0;
    return Number((((curr - prev) / prev) * 100).toFixed(1));
  };

  // All-time net balance
  const allAgg = await prisma.transaction.groupBy({
    by: ['type'],
    where: { userId: req.user.id },
    _sum: { amount: true },
  });
  const totalIncAll = Number(allAgg.find((a) => a.type === 'INCOME')?._sum.amount || 0);
  const totalExpAll = Number(allAgg.find((a) => a.type === 'EXPENSE')?._sum.amount || 0);

  // Category breakdown (expenses)
  const catMap = {};
  currTx
    .filter((t) => t.type === 'EXPENSE')
    .forEach((t) => {
      const key = t.category.name;
      if (!catMap[key]) {
        catMap[key] = { name: key, value: 0, color: t.category.colorHex };
      }
      catMap[key].value += Number(t.amount);
    });

  // Payment method breakdown
  const methodMap = {};
  currTx
    .filter((t) => t.type === 'EXPENSE')
    .forEach((t) => {
      methodMap[t.paymentMethod] = (methodMap[t.paymentMethod] || 0) + Number(t.amount);
    });

  // 6-month trend series
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(year, month - 1 - i, 1);
    const label = d.toLocaleString('en-US', { month: 'short' });
    const y = d.getFullYear();
    const m = d.getMonth();
    const slice = trendTx.filter((t) => {
      const td = new Date(t.date);
      return td.getFullYear() === y && td.getMonth() === m;
    });
    const mInc = sumType(slice, 'INCOME');
    const mExp = sumType(slice, 'EXPENSE');
    months.push({
      month: label,
      income: Number(mInc.toFixed(2)),
      expenses: Number(mExp.toFixed(2)),
      savings: Number((mInc - mExp).toFixed(2)),
    });
  }

  const totalBudget = budgets.reduce((s, b) => s + Number(b.limitAmount), 0);

  res.json({
    success: true,
    data: {
      month,
      year,
      kpis: {
        allTimeBalance: Number((totalIncAll - totalExpAll).toFixed(2)),
        income: Number(income.toFixed(2)),
        expense: Number(expense.toFixed(2)),
        balance: Number(balance.toFixed(2)),
        savingsRate: income > 0 ? Math.round((balance / income) * 100) : 0,
        incomeChange: pctChange(income, prevIncome),
        expenseChange: pctChange(expense, prevExpense),
        totalBudget: Number(totalBudget.toFixed(2)),
        budgetUsedPercent: totalBudget > 0 ? Math.round((expense / totalBudget) * 100) : 0,
        txCount: currTx.length,
        avgDailySpend: Number((expense / Math.max(1, now.getDate())).toFixed(2)),
      },
      monthlyTrend: months,
      categoryBreakdown: Object.values(catMap).sort((a, b) => b.value - a.value),
      paymentBreakdown: Object.entries(methodMap)
        .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
        .sort((a, b) => b.value - a.value),
      recentTransactions: recentTx.map((t) => ({ ...t, amount: Number(t.amount) })),
    },
  });
});

import { prisma } from '../config/prisma.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listBudgets = asyncHandler(async (req, res) => {
  const now = new Date();
  const month = Number(req.query.month) || now.getMonth() + 1;
  const year = Number(req.query.year) || now.getFullYear();

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);

  const [budgets, expenses] = await Promise.all([
    prisma.budget.findMany({
      where: { userId: req.user.id, month, year },
      include: { category: true },
      orderBy: { category: { name: 'asc' } },
    }),
    prisma.transaction.groupBy({
      by: ['categoryId'],
      where: {
        userId: req.user.id,
        type: 'EXPENSE',
        date: { gte: start, lte: end },
      },
      _sum: { amount: true },
    }),
  ]);

  const spentMap = Object.fromEntries(
    expenses.map((e) => [e.categoryId, Number(e._sum.amount || 0)])
  );

  const enriched = budgets.map((b) => {
    const limitAmount = Number(b.limitAmount);
    const spent = spentMap[b.categoryId] || 0;
    const remaining = Math.max(0, limitAmount - spent);
    const percentUsed = limitAmount > 0 ? Math.round((spent / limitAmount) * 100) : 0;
    return {
      ...b,
      limitAmount,
      spent,
      remaining,
      overBy: spent > limitAmount ? Number((spent - limitAmount).toFixed(2)) : 0,
      percentUsed,
    };
  });

  const totalLimit = enriched.reduce((s, b) => s + b.limitAmount, 0);
  const totalSpent = enriched.reduce((s, b) => s + b.spent, 0);

  res.json({
    success: true,
    data: {
      month,
      year,
      summary: {
        totalLimit,
        totalSpent,
        remaining: Math.max(0, totalLimit - totalSpent),
        percentUsed: totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0,
      },
      budgets: enriched,
    },
  });
});

export const upsertBudget = asyncHandler(async (req, res) => {
  const { categoryId, limitAmount, month, year } = req.body;

  const budget = await prisma.budget.upsert({
    where: {
      userId_categoryId_month_year: {
        userId: req.user.id,
        categoryId,
        month,
        year,
      },
    },
    update: { limitAmount, alertSent80: false, alertSent100: false },
    create: {
      userId: req.user.id,
      categoryId,
      limitAmount,
      month,
      year,
    },
    include: { category: true },
  });

  res.status(201).json({
    success: true,
    message: 'Monthly budget saved',
    data: { ...budget, limitAmount: Number(budget.limitAmount) },
  });
});

export const deleteBudget = asyncHandler(async (req, res) => {
  const existing = await prisma.budget.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!existing) throw new ApiError(404, 'Budget not found');

  await prisma.budget.delete({ where: { id: existing.id } });
  res.json({ success: true, message: 'Budget removed' });
});

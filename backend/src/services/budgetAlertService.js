import { prisma } from '../config/prisma.js';
import { sendBudgetAlertEmail } from './emailService.js';

export const checkBudgetAlerts = async (user, categoryId, date) => {
  if (!user.emailAlerts) return;
  const d = new Date(date);
  const month = d.getMonth() + 1;
  const year = d.getFullYear();

  const budget = await prisma.budget.findUnique({
    where: {
      userId_categoryId_month_year: {
        userId: user.id,
        categoryId,
        month,
        year,
      },
    },
    include: { category: true },
  });

  if (!budget) return;

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);

  const agg = await prisma.transaction.aggregate({
    where: {
      userId: user.id,
      categoryId,
      type: 'EXPENSE',
      date: { gte: start, lte: end },
    },
    _sum: { amount: true },
  });

  const spent = Number(agg._sum.amount || 0);
  const limit = Number(budget.limitAmount);
  const percent = limit > 0 ? Math.round((spent / limit) * 100) : 0;

  if (percent >= 100 && !budget.alertSent100) {
    await sendBudgetAlertEmail({ user, categoryName: budget.category.name, spent, limit, percent });
    await prisma.budget.update({
      where: { id: budget.id },
      data: { alertSent100: true, alertSent80: true },
    });
  } else if (percent >= 80 && !budget.alertSent80) {
    await sendBudgetAlertEmail({ user, categoryName: budget.category.name, spent, limit, percent });
    await prisma.budget.update({
      where: { id: budget.id },
      data: { alertSent80: true },
    });
  }
};

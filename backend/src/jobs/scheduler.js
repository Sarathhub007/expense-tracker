import cron from 'node-cron';
import { prisma } from '../config/prisma.js';
import { sendRecurringReminderEmail, sendMonthlyReportEmail } from '../services/emailService.js';

export const runRecurringReminders = async () => {
  const now = new Date();
  const rules = await prisma.recurringRule.findMany({
    where: { active: true },
    include: { user: true },
  });

  let sentCount = 0;
  for (const rule of rules) {
    if (!rule.user?.emailAlerts) continue;
    const due = new Date(rule.nextDueDate);
    const diffDays = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
    const alreadyRemindedToday =
      rule.lastRemindedAt &&
      new Date(rule.lastRemindedAt).toDateString() === now.toDateString();

    if (diffDays <= rule.reminderDays && diffDays >= 0 && !alreadyRemindedToday) {
      await sendRecurringReminderEmail({ user: rule.user, rule });
      await prisma.recurringRule.update({
        where: { id: rule.id },
        data: { lastRemindedAt: now },
      });
      sentCount++;
    }
  }
  return sentCount;
};

export const startScheduler = () => {
  // Daily at 9:00 AM — check recurring bill reminders
  cron.schedule('0 9 * * *', async () => {
    try {
      const sent = await runRecurringReminders();
      if (sent > 0) console.log(`[Cron] Sent ${sent} recurring reminder emails`);
    } catch (err) {
      console.error('[Cron] Recurring reminder error:', err.message);
    }
  });

  // 1st of every month at 9:00 AM — send monthly reports
  cron.schedule('0 9 1 * *', async () => {
    try {
      const users = await prisma.user.findMany({
        where: { reportSchedule: 'MONTHLY', isActive: true },
      });
      const start = new Date();
      start.setMonth(start.getMonth() - 1, 1);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999);

      for (const user of users) {
        const tx = await prisma.transaction.findMany({
          where: { userId: user.id, date: { gte: start, lte: end } },
        });
        const income = tx.filter((t) => t.type === 'INCOME').reduce((s, t) => s + Number(t.amount), 0);
        const expense = tx.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + Number(t.amount), 0);
        const balance = income - expense;
        const savingsRate = income > 0 ? Math.round((balance / income) * 100) : 0;
        await sendMonthlyReportEmail({ user, summary: { income, expense, balance, savingsRate } });
      }
    } catch (err) {
      console.error('[Cron] Monthly report error:', err.message);
    }
  });

  console.log('[Cron] Scheduler active (daily reminders + monthly reports)');
};

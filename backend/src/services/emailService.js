import { resend, isResendConfigured } from '../config/resend.js';
import { env } from '../config/env.js';

export const sendEmail = async ({ to, subject, html }) => {
  if (!isResendConfigured) {
    console.log(`[Email Preview — Resend not configured] To: ${to} | Subject: ${subject}`);
    return { skipped: true, preview: { to, subject } };
  }

  const { data, error } = await resend.emails.send({
    from: env.resendFromEmail,
    to: [to],
    subject,
    html,
  });

  if (error) {
    console.error('[Resend Error]', error);
    return { error };
  }
  return { data };
};

export const sendWelcomeEmail = (user) =>
  sendEmail({
    to: user.email,
    subject: 'Welcome to LedgerFlow — Smart Expense Tracker',
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#0d9488;margin-top:0;">Welcome, ${user.name}!</h2>
        <p style="color:#334155;line-height:1.6;">Your LedgerFlow account is ready. Start tracking daily expenses, configuring monthly budgets, and exploring real-time analytics.</p>
        <a href="${env.clientUrl}/dashboard" style="display:inline-block;margin-top:12px;background:#0d9488;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;">Open Dashboard</a>
      </div>
    `,
  });

export const sendBudgetAlertEmail = ({ user, categoryName, spent, limit, percent }) =>
  sendEmail({
    to: user.email,
    subject: `Budget Alert: ${categoryName} reached ${percent}%`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:${percent >= 100 ? '#f43f5e' : '#d97706'};margin-top:0;">${categoryName} Budget ${percent >= 100 ? 'Exceeded' : 'Warning'}</h2>
        <p style="color:#334155;">Hi ${user.name}, you have spent <strong>$${spent.toFixed(2)}</strong> out of your <strong>$${limit.toFixed(2)}</strong> monthly budget (${percent}%).</p>
        <a href="${env.clientUrl}/budgets" style="display:inline-block;margin-top:12px;background:#0d9488;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;">Review Budgets</a>
      </div>
    `,
  });

export const sendRecurringReminderEmail = ({ user, rule }) =>
  sendEmail({
    to: user.email,
    subject: `Upcoming Reminder: ${rule.title}`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#0d9488;margin-top:0;">Recurring ${rule.type === 'INCOME' ? 'Income' : 'Bill'} Due Soon</h2>
        <p style="color:#334155;">Hi ${user.name}, <strong>${rule.title}</strong> for <strong>$${Number(rule.amount).toFixed(2)}</strong> is due on <strong>${new Date(rule.nextDueDate).toDateString()}</strong>.</p>
      </div>
    `,
  });

export const sendMonthlyReportEmail = ({ user, summary }) =>
  sendEmail({
    to: user.email,
    subject: `Your Monthly Financial Summary — LedgerFlow`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#0d9488;margin-top:0;">Monthly Snapshot for ${user.name}</h2>
        <ul style="color:#334155;line-height:1.8;">
          <li><strong>Total Income:</strong> $${summary.income.toFixed(2)}</li>
          <li><strong>Total Expenses:</strong> $${summary.expense.toFixed(2)}</li>
          <li><strong>Net Savings:</strong> $${summary.balance.toFixed(2)} (${summary.savingsRate}%)</li>
        </ul>
        <a href="${env.clientUrl}/analytics" style="display:inline-block;margin-top:12px;background:#0d9488;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;">View Full Analytics</a>
      </div>
    `,
  });

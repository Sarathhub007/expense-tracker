import { prisma } from '../config/prisma.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { runRecurringReminders } from '../jobs/scheduler.js';

const formatRule = (r) => ({ ...r, amount: Number(r.amount) });

export const listRecurring = asyncHandler(async (req, res) => {
  const rules = await prisma.recurringRule.findMany({
    where: { userId: req.user.id },
    include: { category: true },
    orderBy: { nextDueDate: 'asc' },
  });
  res.json({ success: true, data: rules.map(formatRule) });
});

export const createRecurring = asyncHandler(async (req, res) => {
  const rule = await prisma.recurringRule.create({
    data: { ...req.body, userId: req.user.id },
    include: { category: true },
  });
  res.status(201).json({ success: true, message: 'Recurring rule added', data: formatRule(rule) });
});

export const updateRecurring = asyncHandler(async (req, res) => {
  const existing = await prisma.recurringRule.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!existing) throw new ApiError(404, 'Recurring rule not found');

  const updated = await prisma.recurringRule.update({
    where: { id: existing.id },
    data: req.body,
    include: { category: true },
  });
  res.json({ success: true, message: 'Recurring rule updated', data: formatRule(updated) });
});

export const deleteRecurring = asyncHandler(async (req, res) => {
  const existing = await prisma.recurringRule.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!existing) throw new ApiError(404, 'Recurring rule not found');

  await prisma.recurringRule.delete({ where: { id: existing.id } });
  res.json({ success: true, message: 'Recurring rule deleted' });
});

export const triggerReminders = asyncHandler(async (_req, res) => {
  const sent = await runRecurringReminders();
  res.json({ success: true, message: `Reminder check complete (${sent} notifications dispatched)`, data: { sent } });
});

import { prisma } from '../config/prisma.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { checkBudgetAlerts } from '../services/budgetAlertService.js';

const formatTx = (t) => ({
  ...t,
  amount: Number(t.amount),
});

export const listTransactions = asyncHandler(async (req, res) => {
  const { page, limit, search, type, categoryId, from, to, sortBy, sortOrder } = req.query;

  const where = {
    userId: req.user.id,
    ...(type && type !== 'ALL' ? { type } : {}),
    ...(categoryId && categoryId !== 'ALL' ? { categoryId } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search } },
            { notes: { contains: search } },
            { paymentMethod: { contains: search } },
            { category: { name: { contains: search } } },
          ],
        }
      : {}),
    ...(from || to
      ? {
          date: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(new Date(to).setHours(23, 59, 59, 999)) } : {}),
          },
        }
      : {}),
  };

  const skip = (page - 1) * limit;

  const [total, items] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      include: { category: true },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit,
    }),
  ]);

  res.json({
    success: true,
    data: items.map(formatTx),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const getTransaction = asyncHandler(async (req, res) => {
  const tx = await prisma.transaction.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    include: { category: true },
  });
  if (!tx) throw new ApiError(404, 'Transaction not found');
  res.json({ success: true, data: formatTx(tx) });
});

export const createTransaction = asyncHandler(async (req, res) => {
  const cat = await prisma.category.findFirst({
    where: {
      id: req.body.categoryId,
      OR: [{ isDefault: true }, { userId: req.user.id }],
    },
  });
  if (!cat) throw new ApiError(400, 'Selected category does not exist');

  const tx = await prisma.transaction.create({
    data: {
      ...req.body,
      userId: req.user.id,
    },
    include: { category: true },
  });

  if (tx.type === 'EXPENSE') {
    checkBudgetAlerts(req.user, tx.categoryId, tx.date).catch((e) =>
      console.error('[BudgetAlert]', e.message)
    );
  }

  res.status(201).json({
    success: true,
    message: 'Transaction added successfully',
    data: formatTx(tx),
  });
});

export const updateTransaction = asyncHandler(async (req, res) => {
  const existing = await prisma.transaction.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!existing) throw new ApiError(404, 'Transaction not found');

  const updated = await prisma.transaction.update({
    where: { id: existing.id },
    data: req.body,
    include: { category: true },
  });

  if (updated.type === 'EXPENSE') {
    checkBudgetAlerts(req.user, updated.categoryId, updated.date).catch(() => {});
  }

  res.json({
    success: true,
    message: 'Transaction updated successfully',
    data: formatTx(updated),
  });
});

export const deleteTransaction = asyncHandler(async (req, res) => {
  const existing = await prisma.transaction.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!existing) throw new ApiError(404, 'Transaction not found');

  await prisma.transaction.delete({ where: { id: existing.id } });
  res.json({ success: true, message: 'Transaction deleted successfully' });
});

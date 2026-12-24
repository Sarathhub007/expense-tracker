import { prisma } from '../config/prisma.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listCategories = asyncHandler(async (req, res) => {
  const { type } = req.query;
  const where = {
    OR: [{ isDefault: true }, { userId: req.user.id }],
    ...(type && ['INCOME', 'EXPENSE'].includes(type) ? { type } : {}),
  };
  const categories = await prisma.category.findMany({
    where,
    orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
  });
  res.json({ success: true, data: categories });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await prisma.category.create({
    data: {
      ...req.body,
      userId: req.user.id,
      isDefault: false,
    },
  });
  res.status(201).json({ success: true, message: 'Category created', data: category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await prisma.category.findFirst({
    where: { id: req.params.id, userId: req.user.id, isDefault: false },
  });
  if (!category) {
    throw new ApiError(404, 'Custom category not found');
  }
  await prisma.category.delete({ where: { id: category.id } });
  res.json({ success: true, message: 'Category deleted' });
});

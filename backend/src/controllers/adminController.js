import { prisma } from '../config/prisma.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getPlatformStats = asyncHandler(async (_req, res) => {
  const [totalUsers, proUsers, totalTransactions, volumeAgg, recentUsers] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { plan: 'PRO' } }),
    prisma.transaction.count(),
    prisma.transaction.aggregate({ _sum: { amount: true } }),
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        plan: true,
        isActive: true,
        createdAt: true,
        _count: { select: { transactions: true, budgets: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
    }),
  ]);

  res.json({
    success: true,
    data: {
      stats: {
        totalUsers,
        proUsers,
        freeUsers: totalUsers - proUsers,
        totalTransactions,
        totalVolume: Number(volumeAgg._sum.amount || 0),
      },
      users: recentUsers,
    },
  });
});

export const toggleUserStatus = asyncHandler(async (req, res) => {
  const target = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!target) throw new ApiError(404, 'User not found');
  if (target.id === req.user.id) {
    throw new ApiError(400, 'You cannot deactivate your own admin account');
  }

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: { isActive: !target.isActive },
    select: { id: true, name: true, email: true, role: true, plan: true, isActive: true },
  });

  res.json({
    success: true,
    message: `User ${updated.isActive ? 'activated' : 'deactivated'}`,
    data: updated,
  });
});

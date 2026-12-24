import { verifyAccessToken } from '../utils/jwt.js';
import { prisma } from '../config/prisma.js';
import { ApiError } from './errorHandler.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required. Please sign in.');
  }

  const token = authHeader.split(' ')[1];
  const decoded = verifyAccessToken(token);

  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      plan: true,
      avatarUrl: true,
      preferredCurrency: true,
      reportSchedule: true,
      emailAlerts: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    throw new ApiError(401, 'User account not found or deactivated.');
  }

  req.user = user;
  next();
});

import { prisma } from '../config/prisma.js';
import { signAccessToken, signRefreshToken } from '../utils/jwt.js';

export const sanitizeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  plan: user.plan,
  avatarUrl: user.avatarUrl,
  preferredCurrency: user.preferredCurrency,
  reportSchedule: user.reportSchedule,
  emailAlerts: user.emailAlerts,
  createdAt: user.createdAt,
});

export const issueTokens = async (user) => {
  const payload = { sub: user.id, role: user.role, plan: user.plan };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return { accessToken, refreshToken };
};

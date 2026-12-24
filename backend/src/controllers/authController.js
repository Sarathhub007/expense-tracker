import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getRefreshCookieOptions, verifyRefreshToken } from '../utils/jwt.js';
import { issueTokens, sanitizeUser } from '../services/authService.js';
import { sendWelcomeEmail } from '../services/emailService.js';

const googleClient = env.googleClientId ? new OAuth2Client(env.googleClientId) : null;

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, preferredCurrency } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      preferredCurrency: preferredCurrency || 'USD',
    },
  });

  const { accessToken, refreshToken } = await issueTokens(user);
  res.cookie('refreshToken', refreshToken, getRefreshCookieOptions());
  sendWelcomeEmail(user).catch(() => {});

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: { user: sanitizeUser(user), accessToken },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact support.');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const { accessToken, refreshToken } = await issueTokens(user);
  res.cookie('refreshToken', refreshToken, getRefreshCookieOptions());

  res.json({
    success: true,
    message: 'Signed in successfully',
    data: { user: sanitizeUser(user), accessToken },
  });
});

export const googleLogin = asyncHandler(async (req, res) => {
  if (!googleClient) {
    throw new ApiError(
      503,
      'Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID to backend/.env to enable it.'
    );
  }

  const { credential } = req.body;
  const ticket = await googleClient.verifyIdToken({
    idToken: credential,
    audience: env.googleClientId,
  });
  const payload = ticket.getPayload();
  if (!payload?.email) {
    throw new ApiError(401, 'Unable to verify Google account');
  }

  let user = await prisma.user.findFirst({
    where: { OR: [{ googleId: payload.sub }, { email: payload.email }] },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        name: payload.name || payload.email.split('@')[0],
        email: payload.email,
        googleId: payload.sub,
        avatarUrl: payload.picture || null,
      },
    });
    sendWelcomeEmail(user).catch(() => {});
  } else if (!user.googleId) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { googleId: payload.sub, avatarUrl: user.avatarUrl || payload.picture || null },
    });
  }

  const { accessToken, refreshToken } = await issueTokens(user);
  res.cookie('refreshToken', refreshToken, getRefreshCookieOptions());

  res.json({
    success: true,
    message: 'Google sign-in successful',
    data: { user: sanitizeUser(user), accessToken },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) {
    throw new ApiError(401, 'Refresh token missing');
  }

  const stored = await prisma.refreshToken.findUnique({ where: { token } });
  if (!stored || stored.expiresAt < new Date()) {
    throw new ApiError(401, 'Refresh token invalid or expired');
  }

  const decoded = verifyRefreshToken(token);
  const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account not found');
  }

  // Rotate refresh token
  await prisma.refreshToken.delete({ where: { id: stored.id } });
  const { accessToken, refreshToken } = await issueTokens(user);
  res.cookie('refreshToken', refreshToken, getRefreshCookieOptions());

  res.json({
    success: true,
    data: { user: sanitizeUser(user), accessToken },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token) {
    await prisma.refreshToken.deleteMany({ where: { token } });
  }
  res.clearCookie('refreshToken', getRefreshCookieOptions());
  res.json({ success: true, message: 'Signed out successfully' });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: sanitizeUser(req.user) } });
});

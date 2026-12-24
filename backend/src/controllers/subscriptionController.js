import crypto from 'crypto';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { razorpay, isRazorpayConfigured } from '../config/razorpay.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getStatus = asyncHandler(async (req, res) => {
  const sub = await prisma.subscription.findUnique({ where: { userId: req.user.id } });
  const payments = await prisma.paymentLog.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });
  res.json({
    success: true,
    data: {
      plan: req.user.plan,
      priceInr: env.proPlanPriceInr,
      razorpayConfigured: isRazorpayConfigured,
      razorpayKeyId: isRazorpayConfigured ? env.razorpayKeyId : null,
      subscription: sub,
      payments: payments.map((p) => ({ ...p, amount: Number(p.amount) })),
    },
  });
});

export const createOrder = asyncHandler(async (req, res) => {
  const amountInr = env.proPlanPriceInr;
  const amountPaise = amountInr * 100;

  if (isRazorpayConfigured) {
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `lf_${req.user.id.slice(-8)}_${Date.now()}`,
      notes: { userId: req.user.id, plan: 'PRO' },
    });

    await prisma.paymentLog.create({
      data: {
        userId: req.user.id,
        razorpayOrderId: order.id,
        amount: amountInr,
        currency: 'INR',
        status: 'CREATED',
        isSandbox: false,
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: env.razorpayKeyId,
        isSandbox: false,
      },
    });
  }

  // Sandbox fallback when Razorpay API keys aren't set
  const sandboxOrderId = `order_sandbox_${Date.now()}`;
  await prisma.paymentLog.create({
    data: {
      userId: req.user.id,
      razorpayOrderId: sandboxOrderId,
      amount: amountInr,
      currency: 'INR',
      status: 'CREATED',
      isSandbox: true,
    },
  });

  res.status(201).json({
    success: true,
    data: {
      orderId: sandboxOrderId,
      amount: amountPaise,
      currency: 'INR',
      keyId: null,
      isSandbox: true,
    },
  });
});

const activateProPlan = async (userId, orderId, paymentId) => {
  const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await prisma.$transaction([
    prisma.paymentLog.update({
      where: { razorpayOrderId: orderId },
      data: { razorpayPaymentId: paymentId, status: 'SUCCESS' },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { plan: 'PRO' },
    }),
    prisma.subscription.upsert({
      where: { userId },
      update: { plan: 'PRO', status: 'ACTIVE', currentPeriodEnd: periodEnd },
      create: { userId, plan: 'PRO', status: 'ACTIVE', currentPeriodEnd: periodEnd },
    }),
  ]);
};

export const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  const log = await prisma.paymentLog.findFirst({
    where: { razorpayOrderId: razorpay_order_id, userId: req.user.id },
  });
  if (!log) throw new ApiError(404, 'Payment order not found');

  if (!log.isSandbox) {
    const expected = crypto
      .createHmac('sha256', env.razorpayKeySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expected !== razorpay_signature) {
      await prisma.paymentLog.update({
        where: { id: log.id },
        data: { status: 'FAILED' },
      });
      throw new ApiError(400, 'Invalid Razorpay payment signature');
    }
  }

  await activateProPlan(req.user.id, razorpay_order_id, razorpay_payment_id);

  res.json({
    success: true,
    message: 'Welcome to LedgerFlow Pro! All premium features are now unlocked.',
    data: { plan: 'PRO' },
  });
});

export const handleWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = JSON.stringify(req.body);

  if (isRazorpayConfigured) {
    const expected = crypto
      .createHmac('sha256', env.razorpayWebhookSecret)
      .update(rawBody)
      .digest('hex');
    if (signature !== expected) {
      throw new ApiError(400, 'Invalid webhook signature');
    }
  }

  const event = req.body?.event;
  if (event === 'payment.captured') {
    const payment = req.body.payload?.payment?.entity;
    const orderId = payment?.order_id;
    if (orderId) {
      const log = await prisma.paymentLog.findUnique({ where: { razorpayOrderId: orderId } });
      if (log && log.status !== 'SUCCESS') {
        await activateProPlan(log.userId, orderId, payment.id);
      }
    }
  }

  res.json({ received: true });
});

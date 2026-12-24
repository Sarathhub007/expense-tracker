import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must include an uppercase letter')
    .regex(/[0-9]/, 'Password must include a number'),
  preferredCurrency: z.enum(['USD', 'INR', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const googleAuthSchema = z.object({
  credential: z.string().min(10, 'Google ID token is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  preferredCurrency: z.enum(['USD', 'INR', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']).optional(),
  reportSchedule: z.enum(['MONTHLY', 'WEEKLY', 'NONE']).optional(),
  emailAlerts: z.boolean().optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  type: z.enum(['INCOME', 'EXPENSE']),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Invalid hex color').default('#0d9488'),
  icon: z.string().trim().max(40).default('tag'),
});

export const transactionSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(160),
  categoryId: z.string().min(1, 'Category is required'),
  type: z.enum(['INCOME', 'EXPENSE']),
  amount: z.coerce.number().positive('Amount must be greater than zero').max(999999999),
  currency: z.enum(['USD', 'INR', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']).default('USD'),
  paymentMethod: z.string().trim().min(1).max(60).default('UPI'),
  notes: z.string().trim().max(500).optional().nullable(),
  date: z.coerce.date(),
});

export const transactionQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  type: z.enum(['INCOME', 'EXPENSE', 'ALL']).optional(),
  categoryId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  sortBy: z.enum(['date', 'amount', 'title', 'createdAt']).default('date'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const budgetSchema = z.object({
  categoryId: z.string().min(1, 'Category is required'),
  limitAmount: z.coerce.number().positive('Budget limit must be greater than zero'),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2020).max(2100),
});

export const recurringSchema = z.object({
  title: z.string().trim().min(2).max(160),
  categoryId: z.string().min(1, 'Category is required'),
  type: z.enum(['INCOME', 'EXPENSE']).default('EXPENSE'),
  amount: z.coerce.number().positive(),
  frequency: z.enum(['WEEKLY', 'MONTHLY', 'YEARLY']).default('MONTHLY'),
  nextDueDate: z.coerce.date(),
  reminderDays: z.coerce.number().int().min(0).max(30).default(3),
  active: z.boolean().default(true),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

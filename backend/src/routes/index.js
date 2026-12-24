import { Router } from 'express';
import { listCategories, createCategory, deleteCategory } from '../controllers/categoryController.js';
import {
  listTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from '../controllers/transactionController.js';
import { listBudgets, upsertBudget, deleteBudget } from '../controllers/budgetController.js';
import { getSummary } from '../controllers/analyticsController.js';
import { getRates } from '../controllers/currencyController.js';
import {
  listRecurring,
  createRecurring,
  updateRecurring,
  deleteRecurring,
  triggerReminders,
} from '../controllers/recurringController.js';
import { exportExcel, exportPdf } from '../controllers/exportController.js';
import { getInsights } from '../controllers/insightController.js';
import {
  getStatus,
  createOrder,
  verifyPayment,
  handleWebhook,
} from '../controllers/subscriptionController.js';
import { getPlatformStats, toggleUserStatus } from '../controllers/adminController.js';

import { authenticate } from '../middlewares/auth.js';
import { requireRole, requirePlan } from '../middlewares/rbac.js';
import { validate } from '../middlewares/validate.js';
import {
  categorySchema,
  transactionSchema,
  transactionQuerySchema,
  budgetSchema,
  recurringSchema,
  verifyPaymentSchema,
} from '../validators/schemas.js';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, status: 'ok', service: 'LedgerFlow API', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);

// Categories
const categories = Router();
categories.use(authenticate);
categories.get('/', listCategories);
categories.post('/', validate(categorySchema), createCategory);
categories.delete('/:id', deleteCategory);
router.use('/categories', categories);

// Transactions
const transactions = Router();
transactions.use(authenticate);
transactions.get('/', validate(transactionQuerySchema, 'query'), listTransactions);
transactions.get('/:id', getTransaction);
transactions.post('/', validate(transactionSchema), createTransaction);
transactions.put('/:id', validate(transactionSchema.partial()), updateTransaction);
transactions.delete('/:id', deleteTransaction);
router.use('/transactions', transactions);

// Budgets
const budgets = Router();
budgets.use(authenticate);
budgets.get('/', listBudgets);
budgets.post('/', validate(budgetSchema), upsertBudget);
budgets.put('/', validate(budgetSchema), upsertBudget);
budgets.delete('/:id', deleteBudget);
router.use('/budgets', budgets);

// Analytics
router.get('/analytics/summary', authenticate, getSummary);

// Currency rates (ExchangeRate API)
router.get('/currency/rates', getRates);

// Recurring rules & reminders
const recurring = Router();
recurring.use(authenticate);
recurring.get('/', listRecurring);
recurring.post('/', validate(recurringSchema), createRecurring);
recurring.put('/:id', validate(recurringSchema.partial()), updateRecurring);
recurring.delete('/:id', deleteRecurring);
recurring.post('/trigger-reminders', triggerReminders);
router.use('/recurring', recurring);

// Exports (Excel / PDF)
router.get('/exports/excel', authenticate, exportExcel);
router.get('/exports/pdf', authenticate, exportPdf);

// AI Insights (PRO / ADMIN)
router.get('/insights', authenticate, requirePlan('PRO'), getInsights);

// Subscriptions & Razorpay
const subs = Router();
subs.post('/webhook', handleWebhook); // Public HMAC-verified webhook
subs.use(authenticate);
subs.get('/status', getStatus);
subs.post('/create-order', createOrder);
subs.post('/verify', validate(verifyPaymentSchema), verifyPayment);
router.use('/subscriptions', subs);

// Admin (RBAC)
const admin = Router();
admin.use(authenticate, requireRole('ADMIN'));
admin.get('/stats', getPlatformStats);
admin.patch('/users/:id/toggle', toggleUserStatus);
router.use('/admin', admin);

export default router;

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  { name: 'Food', type: 'EXPENSE', colorHex: '#f97316', icon: 'utensils', isDefault: true },
  { name: 'Housing', type: 'EXPENSE', colorHex: '#6366f1', icon: 'home', isDefault: true },
  { name: 'Travel', type: 'EXPENSE', colorHex: '#0ea5e9', icon: 'plane', isDefault: true },
  { name: 'Shopping', type: 'EXPENSE', colorHex: '#ec4899', icon: 'shopping-bag', isDefault: true },
  { name: 'Bills', type: 'EXPENSE', colorHex: '#14b8a6', icon: 'receipt', isDefault: true },
  { name: 'Entertainment', type: 'EXPENSE', colorHex: '#8b5cf6', icon: 'film', isDefault: true },
  { name: 'Healthcare', type: 'EXPENSE', colorHex: '#ef4444', icon: 'heart-pulse', isDefault: true },
  { name: 'Salary', type: 'INCOME', colorHex: '#10b981', icon: 'briefcase', isDefault: true },
  { name: 'Freelance', type: 'INCOME', colorHex: '#22c55e', icon: 'laptop', isDefault: true },
  { name: 'Investments', type: 'INCOME', colorHex: '#06b6d4', icon: 'trending-up', isDefault: true },
];

async function main() {
  console.log('Seeding LedgerFlow database...');

  // 1. Seed default categories idempotently
  const catMap = {};
  for (const cat of DEFAULT_CATEGORIES) {
    let existing = await prisma.category.findFirst({
      where: { name: cat.name, type: cat.type, isDefault: true },
    });
    if (!existing) {
      existing = await prisma.category.create({ data: cat });
    }
    catMap[cat.name] = existing;
  }

  // 2. Seed demo user (PRO plan so user can immediately explore all features)
  const demoPassword = await bcrypt.hash('Demo@1234', 10);
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@ledgerflow.app' },
    update: {},
    create: {
      name: 'Aarav Rao',
      email: 'demo@ledgerflow.app',
      passwordHash: demoPassword,
      role: 'USER',
      plan: 'PRO',
      preferredCurrency: 'USD',
      subscription: {
        create: {
          plan: 'PRO',
          status: 'ACTIVE',
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      },
    },
  });

  // 3. Seed admin user
  const adminPassword = await bcrypt.hash('Admin@1234', 10);
  await prisma.user.upsert({
    where: { email: 'admin@ledgerflow.app' },
    update: {},
    create: {
      name: 'LedgerFlow Admin',
      email: 'admin@ledgerflow.app',
      passwordHash: adminPassword,
      role: 'ADMIN',
      plan: 'PRO',
      preferredCurrency: 'USD',
    },
  });

  // 4. Seed sample transactions across last 6 months if user has none
  const txCount = await prisma.transaction.count({ where: { userId: demoUser.id } });
  if (txCount === 0) {
    const now = new Date();
    const monthDate = (monthsAgo, day) => {
      const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, Math.min(day, 28));
      return d;
    };

    const seedTx = [
      // Current month
      { title: 'Monthly Tech Salary', cat: 'Salary', type: 'INCOME', amount: 6800, method: 'Bank Transfer', date: monthDate(0, 1), notes: 'Direct deposit' },
      { title: 'Skyline Apartments Rent', cat: 'Housing', type: 'EXPENSE', amount: 1650, method: 'Bank Transfer', date: monthDate(0, 3), notes: 'Monthly lease' },
      { title: 'UI Consulting Retainer', cat: 'Freelance', type: 'INCOME', amount: 1650, method: 'Bank Transfer', date: monthDate(0, 5), notes: 'Acme Corp sprint' },
      { title: 'Whole Foods Groceries', cat: 'Food', type: 'EXPENSE', amount: 245.5, method: 'Credit Card', date: monthDate(0, 6), notes: 'Weekly groceries' },
      { title: 'IndiGo Flight Booking', cat: 'Travel', type: 'EXPENSE', amount: 312.0, method: 'Credit Card', date: monthDate(0, 8), notes: 'Weekend trip' },
      { title: 'Electricity & Fiber Bill', cat: 'Bills', type: 'EXPENSE', amount: 168.4, method: 'UPI', date: monthDate(0, 10), notes: 'Auto-pay utility' },
      { title: 'Winter Jacket — Uniqlo', cat: 'Shopping', type: 'EXPENSE', amount: 189.99, method: 'Debit Card', date: monthDate(0, 12), notes: 'Seasonal sale' },
      { title: 'Blue Tokai & Dinner', cat: 'Food', type: 'EXPENSE', amount: 142.3, method: 'UPI', date: monthDate(0, 14), notes: 'Weekend outing' },
      { title: 'Netflix + Spotify Duo', cat: 'Entertainment', type: 'EXPENSE', amount: 44.0, method: 'Credit Card', date: monthDate(0, 15), notes: 'Monthly subscriptions' },
      { title: 'Mechanical Keyboard', cat: 'Shopping', type: 'EXPENSE', amount: 249.0, method: 'Credit Card', date: monthDate(0, 17), notes: 'Desk upgrade' },
      { title: 'Uber City Rides', cat: 'Travel', type: 'EXPENSE', amount: 68.5, method: 'UPI', date: monthDate(0, 19), notes: 'Commute rides' },
      { title: 'Swiggy Food Orders', cat: 'Food', type: 'EXPENSE', amount: 166.75, method: 'UPI', date: monthDate(0, 21), notes: 'Office lunches' },
      { title: 'Cloud Hosting & Phone', cat: 'Bills', type: 'EXPENSE', amount: 112.0, method: 'Credit Card', date: monthDate(0, 22), notes: 'AWS + Mobile' },
      { title: 'Concert Tickets', cat: 'Entertainment', type: 'EXPENSE', amount: 145.0, method: 'Credit Card', date: monthDate(0, 23), notes: 'Live show' },
      // Previous 5 months for rich charts
      { title: 'Monthly Tech Salary', cat: 'Salary', type: 'INCOME', amount: 6800, method: 'Bank Transfer', date: monthDate(1, 1) },
      { title: 'Freelance Design Sprint', cat: 'Freelance', type: 'INCOME', amount: 700, method: 'Bank Transfer', date: monthDate(1, 12) },
      { title: 'Rent & Maintenance', cat: 'Housing', type: 'EXPENSE', amount: 1650, method: 'Bank Transfer', date: monthDate(1, 3) },
      { title: 'Groceries & Dining', cat: 'Food', type: 'EXPENSE', amount: 620, method: 'UPI', date: monthDate(1, 15) },
      { title: 'Utilities & Bills', cat: 'Bills', type: 'EXPENSE', amount: 290, method: 'UPI', date: monthDate(1, 18) },
      { title: 'Holiday Travel', cat: 'Travel', type: 'EXPENSE', amount: 490, method: 'Credit Card', date: monthDate(1, 20) },
      { title: 'Monthly Shopping', cat: 'Shopping', type: 'EXPENSE', amount: 310, method: 'Debit Card', date: monthDate(1, 24) },

      { title: 'Monthly Tech Salary', cat: 'Salary', type: 'INCOME', amount: 6600, method: 'Bank Transfer', date: monthDate(2, 1) },
      { title: 'Dividend Payout', cat: 'Investments', type: 'INCOME', amount: 420, method: 'Bank Transfer', date: monthDate(2, 14) },
      { title: 'Rent & Maintenance', cat: 'Housing', type: 'EXPENSE', amount: 1650, method: 'Bank Transfer', date: monthDate(2, 3) },
      { title: 'Food & Cafes', cat: 'Food', type: 'EXPENSE', amount: 580, method: 'UPI', date: monthDate(2, 11) },
      { title: 'Flight & Hotel', cat: 'Travel', type: 'EXPENSE', amount: 740, method: 'Credit Card', date: monthDate(2, 19) },
      { title: 'Bills & Internet', cat: 'Bills', type: 'EXPENSE', amount: 275, method: 'UPI', date: monthDate(2, 22) },

      { title: 'Monthly Tech Salary', cat: 'Salary', type: 'INCOME', amount: 6600, method: 'Bank Transfer', date: monthDate(3, 1) },
      { title: 'Rent & Maintenance', cat: 'Housing', type: 'EXPENSE', amount: 1650, method: 'Bank Transfer', date: monthDate(3, 3) },
      { title: 'Food & Groceries', cat: 'Food', type: 'EXPENSE', amount: 510, method: 'Credit Card', date: monthDate(3, 13) },
      { title: 'Gadgets & Clothes', cat: 'Shopping', type: 'EXPENSE', amount: 415, method: 'Credit Card', date: monthDate(3, 17) },
      { title: 'Bills & Subscriptions', cat: 'Bills', type: 'EXPENSE', amount: 260, method: 'UPI', date: monthDate(3, 21) },

      { title: 'Monthly Tech Salary', cat: 'Salary', type: 'INCOME', amount: 6400, method: 'Bank Transfer', date: monthDate(4, 1) },
      { title: 'Consulting Bonus', cat: 'Freelance', type: 'INCOME', amount: 850, method: 'Bank Transfer', date: monthDate(4, 10) },
      { title: 'Rent & Maintenance', cat: 'Housing', type: 'EXPENSE', amount: 1650, method: 'Bank Transfer', date: monthDate(4, 3) },
      { title: 'Food & Dining', cat: 'Food', type: 'EXPENSE', amount: 590, method: 'UPI', date: monthDate(4, 12) },
      { title: 'Weekend Roadtrip', cat: 'Travel', type: 'EXPENSE', amount: 360, method: 'Credit Card', date: monthDate(4, 20) },

      { title: 'Monthly Tech Salary', cat: 'Salary', type: 'INCOME', amount: 6400, method: 'Bank Transfer', date: monthDate(5, 1) },
      { title: 'Rent & Maintenance', cat: 'Housing', type: 'EXPENSE', amount: 1650, method: 'Bank Transfer', date: monthDate(5, 3) },
      { title: 'Food & Groceries', cat: 'Food', type: 'EXPENSE', amount: 540, method: 'UPI', date: monthDate(5, 14) },
      { title: 'Annual Checkup', cat: 'Healthcare', type: 'EXPENSE', amount: 220, method: 'Debit Card', date: monthDate(5, 18) },
      { title: 'Bills & Phone', cat: 'Bills', type: 'EXPENSE', amount: 255, method: 'UPI', date: monthDate(5, 22) },
    ];

    await prisma.transaction.createMany({
      data: seedTx.map((t) => ({
        userId: demoUser.id,
        categoryId: catMap[t.cat].id,
        type: t.type,
        amount: t.amount,
        currency: 'USD',
        title: t.title,
        paymentMethod: t.method,
        notes: t.notes || null,
        date: t.date,
      })),
    });
  }

  // 5. Seed current month budgets for demo user
  const month = new Date().getMonth() + 1;
  const year = new Date().getFullYear();
  const budgetDefaults = [
    { cat: 'Food', limit: 650 },
    { cat: 'Housing', limit: 1800 },
    { cat: 'Travel', limit: 500 },
    { cat: 'Shopping', limit: 450 },
    { cat: 'Bills', limit: 400 },
    { cat: 'Entertainment', limit: 250 },
  ];

  for (const b of budgetDefaults) {
    await prisma.budget.upsert({
      where: {
        userId_categoryId_month_year: {
          userId: demoUser.id,
          categoryId: catMap[b.cat].id,
          month,
          year,
        },
      },
      update: {},
      create: {
        userId: demoUser.id,
        categoryId: catMap[b.cat].id,
        limitAmount: b.limit,
        month,
        year,
      },
    });
  }

  // 6. Seed recurring rules
  const recCount = await prisma.recurringRule.count({ where: { userId: demoUser.id } });
  if (recCount === 0) {
    const nextMonth = (day) => new Date(year, month, day);
    await prisma.recurringRule.createMany({
      data: [
        { userId: demoUser.id, categoryId: catMap['Housing'].id, title: 'Skyline Apartments Rent', type: 'EXPENSE', amount: 1650, frequency: 'MONTHLY', nextDueDate: nextMonth(3), reminderDays: 3 },
        { userId: demoUser.id, categoryId: catMap['Bills'].id, title: 'Fiber Internet & Power', type: 'EXPENSE', amount: 168.4, frequency: 'MONTHLY', nextDueDate: nextMonth(12), reminderDays: 3 },
        { userId: demoUser.id, categoryId: catMap['Entertainment'].id, title: 'Netflix + Spotify Duo', type: 'EXPENSE', amount: 44, frequency: 'MONTHLY', nextDueDate: nextMonth(18), reminderDays: 2 },
        { userId: demoUser.id, categoryId: catMap['Salary'].id, title: 'Monthly Tech Salary', type: 'INCOME', amount: 6800, frequency: 'MONTHLY', nextDueDate: nextMonth(1), reminderDays: 1 },
      ],
    });
  }

  console.log('Seed completed!');
  console.log('Demo user:  demo@ledgerflow.app / Demo@1234 (Role: USER, Plan: PRO)');
  console.log('Admin user: admin@ledgerflow.app / Admin@1234 (Role: ADMIN, Plan: PRO)');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

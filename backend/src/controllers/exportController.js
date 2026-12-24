import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const getFilteredTransactions = async (userId, query) => {
  const { type, from, to } = query;
  return prisma.transaction.findMany({
    where: {
      userId,
      ...(type && type !== 'ALL' ? { type } : {}),
      ...(from || to
        ? {
            date: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(new Date(to).setHours(23, 59, 59, 999)) } : {}),
            },
          }
        : {}),
    },
    include: { category: true },
    orderBy: { date: 'desc' },
  });
};

export const exportExcel = asyncHandler(async (req, res) => {
  const transactions = await getFilteredTransactions(req.user.id, req.query);

  const wb = new ExcelJS.Workbook();
  wb.creator = 'LedgerFlow Smart Expense Tracker';
  const sheet = wb.addWorksheet('Transactions');

  sheet.columns = [
    { header: 'Date', key: 'date', width: 14 },
    { header: 'Title', key: 'title', width: 30 },
    { header: 'Category', key: 'category', width: 18 },
    { header: 'Type', key: 'type', width: 12 },
    { header: 'Amount', key: 'amount', width: 14 },
    { header: 'Currency', key: 'currency', width: 10 },
    { header: 'Payment Method', key: 'method', width: 18 },
    { header: 'Notes', key: 'notes', width: 30 },
  ];

  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0D9488' },
  };

  transactions.forEach((tx) => {
    sheet.addRow({
      date: new Date(tx.date).toISOString().slice(0, 10),
      title: tx.title,
      category: tx.category.name,
      type: tx.type,
      amount: Number(tx.amount),
      currency: tx.currency,
      method: tx.paymentMethod,
      notes: tx.notes || '',
    });
  });

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', 'attachment; filename="ledgerflow-transactions.xlsx"');
  await wb.xlsx.write(res);
  res.end();
});

export const exportPdf = asyncHandler(async (req, res) => {
  const transactions = await getFilteredTransactions(req.user.id, req.query);
  const income = transactions.filter((t) => t.type === 'INCOME').reduce((s, t) => s + Number(t.amount), 0);
  const expense = transactions.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + Number(t.amount), 0);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="ledgerflow-report.pdf"');

  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  doc.pipe(res);

  doc.fontSize(20).fillColor('#0d9488').text('LedgerFlow — Expense Report', { align: 'left' });
  doc.fontSize(10).fillColor('#64748b').text(`Prepared for: ${req.user.name} (${req.user.email})`);
  doc.text(`Generated: ${new Date().toLocaleString()}`);
  doc.moveDown();

  doc.fontSize(11).fillColor('#0f172a');
  doc.text(`Total Income:   $${income.toFixed(2)}`);
  doc.text(`Total Expenses: $${expense.toFixed(2)}`);
  doc.text(`Net Balance:    $${(income - expense).toFixed(2)}`);
  doc.moveDown();

  doc.fontSize(10).fillColor('#0d9488').text('DATE         | TYPE     | CATEGORY       | AMOUNT       | TITLE');
  doc.moveTo(40, doc.y + 2).lineTo(555, doc.y + 2).stroke('#cbd5e1');
  doc.moveDown(0.5);

  doc.fontSize(9).fillColor('#1e293b');
  transactions.slice(0, 80).forEach((tx) => {
    const line = [
      new Date(tx.date).toISOString().slice(0, 10),
      tx.type.padEnd(8, ' '),
      tx.category.name.slice(0, 14).padEnd(14, ' '),
      `${tx.type === 'INCOME' ? '+' : '-'}$${Number(tx.amount).toFixed(2)}`.padEnd(12, ' '),
      tx.title.slice(0, 32),
    ].join(' | ');
    doc.text(line);
  });

  doc.end();
});

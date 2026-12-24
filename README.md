# LedgerFlow — Smart Expense Tracker

A full-stack personal finance web application built with **React + Vite + Tailwind CSS**, **Node.js + Express (MVC)**, **MySQL + Prisma**, **JWT + bcrypt**, **Recharts**, **Axios**, and **Zod**.

## Project Structure

```text
D:\expense-tracker\
├── frontend\     # React 18 + Vite + Tailwind CSS + Recharts + Axios
├── backend\      # Node.js + Express (MVC) + Prisma ORM + MySQL + Swagger
├── docker-compose.yml
└── README.md
```

## Features

- **Authentication & Security:** Email/Password registration & login (JWT access + HttpOnly refresh cookie rotation, `bcrypt`), Google OAuth 2.0 hook, RBAC (`USER` / `ADMIN`), Zod validation, Helmet, CORS, rate limiting, global error handling.
- **Dashboard & Analytics:** Net balance, monthly income/expenses, savings rate, budget progress, interactive Recharts bar/area/donut charts, payment method breakdown.
- **Transactions:** Full CRUD, debounced search, type/category/date filters, server-side pagination, Excel (`.xlsx`) & PDF exports.
- **Budgets:** Monthly per-category limits with live spend progress and automatic 80% / 100% email alert flags.
- **External Integrations (with graceful dev fallbacks):**
  - **Google OAuth 2.0** (`GOOGLE_CLIENT_ID`)
  - **Razorpay** subscriptions & HMAC webhook (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, sandbox test mode when unset)
  - **Resend** email notifications & monthly reports (`RESEND_API_KEY`, console preview when unset)
  - **ExchangeRate API** currency switcher with 1-hour cache (`EXCHANGE_RATE_API_KEY`, fallback rates when unset)
  - **Cloudinary** avatar uploads (`CLOUDINARY_*`, local base64 fallback in dev when unset)
- **Bonus Challenges:** Excel/PDF exports, AI spending insights engine (PRO), recurring expense reminders (`node-cron`), Dark/Light mode synced with `<meta name="color-scheme">`.

## Local Setup

### 1. MySQL Database
Ensure MySQL 8 is running locally (your `MySQL80` Windows service is already running) and update `DATABASE_URL` in `backend/.env` with your MySQL root password:

```env
DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/ledgerflow_db"
```

Create the database once (or let Prisma create it during `db push`):
```sql
CREATE DATABASE ledgerflow_db;
```

### 2. Backend (`D:\expense-tracker\backend`)
```bash
cd D:\expense-tracker\backend
npm install
npm run prisma:generate
npm run prisma:push
npm run seed
npm run dev
```

- API Base URL: `http://localhost:5000/api`
- Swagger UI API Docs: `http://localhost:5000/api/docs`

### 3. Frontend (`D:\expense-tracker\frontend`)
```bash
cd D:\expense-tracker\frontend
npm install
npm run dev
```

- App URL: `http://localhost:5173`

## Seeded Demo Credentials

| Role | Email | Password | Plan |
| :--- | :--- | :--- | :--- |
| User | `demo@ledgerflow.app` | `Demo@1234` | PRO |
| Admin | `admin@ledgerflow.app` | `Admin@1234` | PRO |

## Deployment Guide

- **Database:** PlanetScale / Railway / Aiven MySQL (set `DATABASE_URL`).
- **Backend:** Render / Railway (Build: `npm install && npm run prisma:generate && npm run prisma:push`, Start: `npm start`).
- **Frontend:** Vercel / Netlify (Build: `npm run build`, Output: `dist`, env: `VITE_API_URL=https://your-api.com/api`).

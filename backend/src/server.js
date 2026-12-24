import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { startScheduler } from './jobs/scheduler.js';

const startServer = async () => {
  try {
    await prisma.$connect();
    console.log('[DB] Connected to MySQL via Prisma');
  } catch (err) {
    console.error('[DB] Warning: Could not connect to MySQL yet:', err.message);
    console.error('[DB] Check DATABASE_URL in backend/.env and run: npm run prisma:push && npm run seed');
  }

  app.listen(env.port, () => {
    console.log(`[API] LedgerFlow backend running on http://localhost:${env.port}`);
    console.log(`[Docs] Swagger UI available at http://localhost:${env.port}/api/docs`);
  });

  if (env.enableCron) {
    startScheduler();
  }
};

startServer();

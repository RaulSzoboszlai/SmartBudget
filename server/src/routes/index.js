import { Router } from 'express';
import authRoutes from './auth.js';
import budgetRoutes from './budgets.js';
import categoryRoutes from './categories.js';
import dashboardRoutes from './dashboard.js';
import { exportRouter, statsRouter } from './stats.js';
import transactionRoutes from './transactions.js';

const router = Router();

router.get('/health', (req, res) => res.json({ status: 'ok' }));

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/transactions', transactionRoutes);
router.use('/budgets', budgetRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/stats', statsRouter);
router.use('/export', exportRouter);

export default router;

import { Router } from 'express';
import authRoutes from './auth.js';
import categoryRoutes from './categories.js';
import transactionRoutes from './transactions.js';

const router = Router();

router.get('/health', (req, res) => res.json({ status: 'ok' }));

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/transactions', transactionRoutes);

export default router;

import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import * as dashboardService from '../services/dashboard.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get(
  '/',
  auth,
  asyncHandler(async (req, res) => {
    res.json(await dashboardService.get(req.user.id));
  })
);

export default router;

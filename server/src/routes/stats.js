import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as statsService from '../services/stats.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { rangeQuerySchema } from '../validators/stats.js';

/** Montat pe /api/stats */
export const statsRouter = Router();

statsRouter.get(
  '/',
  auth,
  validate(rangeQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    res.json(await statsService.get(req.user.id, req.validQuery));
  })
);

/** Montat pe /api/export */
export const exportRouter = Router();

exportRouter.get(
  '/csv',
  auth,
  validate(rangeQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const { from, to } = req.validQuery;
    const csv = await statsService.exportCsv(req.user.id, { from, to });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="smartbudget_${from}_${to}.csv"`);
    res.send(csv);
  })
);

import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as transactionsService from '../services/transactions.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseId } from '../utils/params.js';
import { transactionQuerySchema, transactionSchema } from '../validators/transactions.js';

const router = Router();
const NOT_FOUND = 'Tranzacția nu a fost găsită.';

router.use(auth);

router.get(
  '/',
  validate(transactionQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    res.json(await transactionsService.list(req.user.id, req.validQuery));
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json(await transactionsService.getById(req.user.id, parseId(req.params.id, NOT_FOUND)));
  })
);

router.post(
  '/',
  validate(transactionSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await transactionsService.create(req.user.id, req.body));
  })
);

router.put(
  '/:id',
  validate(transactionSchema),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, NOT_FOUND);
    res.json(await transactionsService.update(req.user.id, id, req.body));
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await transactionsService.remove(req.user.id, parseId(req.params.id, NOT_FOUND));
    res.status(204).end();
  })
);

export default router;

import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as budgetsService from '../services/budgets.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseId } from '../utils/params.js';
import { budgetSchema } from '../validators/budgets.js';

const router = Router();
const NOT_FOUND = 'Bugetul nu a fost găsit.';

router.use(auth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await budgetsService.list(req.user.id));
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json(await budgetsService.getById(req.user.id, parseId(req.params.id, NOT_FOUND)));
  })
);

router.post(
  '/',
  validate(budgetSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await budgetsService.create(req.user.id, req.body));
  })
);

router.put(
  '/:id',
  validate(budgetSchema),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, NOT_FOUND);
    res.json(await budgetsService.update(req.user.id, id, req.body));
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await budgetsService.remove(req.user.id, parseId(req.params.id, NOT_FOUND));
    res.status(204).end();
  })
);

export default router;

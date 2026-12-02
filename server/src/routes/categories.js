import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as categoriesService from '../services/categories.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseId } from '../utils/params.js';
import { categorySchema } from '../validators/categories.js';

const router = Router();
const NOT_FOUND = 'Categoria nu a fost găsită.';

router.use(auth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await categoriesService.list(req.user.id));
  })
);

router.post(
  '/',
  validate(categorySchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await categoriesService.create(req.user.id, req.body));
  })
);

router.put(
  '/:id',
  validate(categorySchema),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, NOT_FOUND);
    res.json(await categoriesService.update(req.user.id, id, req.body));
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await categoriesService.remove(req.user.id, parseId(req.params.id, NOT_FOUND));
    res.status(204).end();
  })
);

export default router;

import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import * as authService from '../services/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { loginSchema, registerSchema, resendCodeSchema, verifySchema } from '../validators/auth.js';

const router = Router();

router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await authService.register(req.body));
  })
);

router.post(
  '/verify',
  validate(verifySchema),
  asyncHandler(async (req, res) => {
    res.json(await authService.verify(req.body));
  })
);

router.post(
  '/resend-code',
  validate(resendCodeSchema),
  asyncHandler(async (req, res) => {
    res.json(await authService.resendCode(req.body));
  })
);

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    res.json(await authService.login(req.body));
  })
);

export default router;

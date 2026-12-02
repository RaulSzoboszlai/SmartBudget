import { z } from 'zod';
import { email } from './common.js';

// bcrypt folosește doar primii 72 de octeți ai parolei.
const newPassword = z
  .string({ error: 'Parola este obligatorie.' })
  .min(8, 'Parola trebuie să aibă minim 8 caractere.')
  .max(72, 'Parola poate avea maxim 72 de caractere.');

export const registerSchema = z.object({
  email,
  password: newPassword,
});

export const verifySchema = z.object({
  email,
  code: z
    .string({ error: 'Introdu codul de verificare.' })
    .trim()
    .regex(/^\d{6}$/, 'Codul are 6 cifre.'),
});

export const resendCodeSchema = z.object({
  email,
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Parola este obligatorie.' }).min(1, 'Parola este obligatorie.'),
});

import { z } from 'zod';
import { txType } from './common.js';

export const categorySchema = z.object({
  name: z
    .string({ error: 'Numele categoriei este obligatoriu.' })
    .trim()
    .min(2, 'Numele categoriei trebuie să aibă minim 2 caractere.')
    .max(50, 'Numele categoriei poate avea maxim 50 de caractere.'),
  type: txType,
});

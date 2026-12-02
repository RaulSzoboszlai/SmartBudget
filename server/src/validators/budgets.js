import { z } from 'zod';
import { categoryIds, isoDate, money } from './common.js';

export const budgetSchema = z
  .object({
    name: z
      .string({ error: 'Numele bugetului este obligatoriu.' })
      .trim()
      .min(2, 'Numele bugetului trebuie să aibă minim 2 caractere.')
      .max(50, 'Numele bugetului poate avea maxim 50 de caractere.'),
    limitAmount: money({
      label: 'Limita',
      positiveMsg: 'Limita trebuie să fie mai mare ca 0.',
      max: 100_000_000,
    }),
    startDate: isoDate('Data de început nu este validă.'),
    endDate: isoDate('Data de sfârșit nu este validă.'),
    categoryIds,
  })
  .refine((d) => d.startDate <= d.endDate, {
    message: 'Data de sfârșit trebuie să fie după data de început.',
    path: ['endDate'],
  });

import { z } from 'zod';
import {
  FREQUENCIES,
  TYPES,
  categoryIds,
  id,
  isoDate,
  money,
  optionalQuery,
  txType,
} from './common.js';

const recurring = z.object(
  {
    frequency: z.enum(FREQUENCIES, { error: 'Frecvența nu este validă.' }),
    nextDueDate: isoDate('Data următoarei plăți nu este validă.'),
  },
  { error: 'Recurența nu este validă.' }
);

export const transactionSchema = z
  .object({
    type: txType,
    amount: money({
      label: 'Suma',
      positiveMsg: 'Suma trebuie să fie mai mare ca 0.',
      max: 1_000_000,
    }),
    date: isoDate('Data nu este validă.'),
    description: z
      .string({ error: 'Descrierea trebuie să fie text.' })
      .trim()
      .max(255, 'Descrierea poate avea maxim 255 de caractere.')
      .nullish()
      .transform((v) => (v ? v : null)),
    categoryIds,
    recurring: recurring.nullish().transform((v) => v ?? null),
    profileId: z
      .number({ error: 'Profilul nu este valid.' })
      .int('Profilul nu este valid.')
      .positive('Profilul nu este valid.')
      .nullish()
      .transform((v) => v ?? null),
  })
  .refine((d) => !d.recurring || d.recurring.nextDueDate > d.date, {
    message: 'Următoarea plată trebuie să fie după data tranzacției.',
    path: ['recurring', 'nextDueDate'],
  });

const amountFilter = (label) =>
  optionalQuery(z.coerce.number({ error: `${label} nu este validă.` }).min(0, `${label} nu poate fi negativă.`));

export const transactionQuerySchema = z.object({
  search: optionalQuery(z.string().trim().max(100, 'Căutarea poate avea maxim 100 de caractere.')),
  from: optionalQuery(isoDate('Data de început nu este validă.')),
  to: optionalQuery(isoDate('Data de sfârșit nu este validă.')),
  type: optionalQuery(z.enum(TYPES, { error: 'Tipul nu este valid.' })),
  categoryId: optionalQuery(id('Categoria nu este validă.')),
  minAmount: amountFilter('Suma minimă'),
  maxAmount: amountFilter('Suma maximă'),
});

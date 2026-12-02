import { z } from 'zod';
import {
  TYPES,
  categoryIds,
  id,
  isoDate,
  money,
  optionalQuery,
  txType,
} from './common.js';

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
    profileId: z
      .number({ error: 'Profilul nu este valid.' })
      .int('Profilul nu este valid.')
      .positive('Profilul nu este valid.')
      .nullish()
      .transform((v) => v ?? null),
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

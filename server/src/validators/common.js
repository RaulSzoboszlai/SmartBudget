import { z } from 'zod';
import { isValidISODate } from '../utils/dates.js';

export const TYPES = ['income', 'expense'];
export const FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const email = z
  .string({ error: 'Emailul este obligatoriu.' })
  .trim()
  .toLowerCase()
  .max(255, 'Emailul este prea lung.')
  .regex(EMAIL_RE, 'Adresa de email nu este validă.');

export const txType = z.enum(TYPES, { error: 'Tipul trebuie să fie venit sau cheltuială.' });

/** Dată "YYYY-MM-DD" care există în calendar. */
export const isoDate = (message) =>
  z.string({ error: message }).refine(isValidISODate, message);

const hasMax2Decimals = (n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

/** Sumă > 0, cel mult `max`, cu maximum 2 zecimale. Acceptă și string numeric. */
export const money = ({ label, positiveMsg, max }) =>
  z.coerce
    .number({ error: `${label} trebuie să fie un număr.` })
    .refine(Number.isFinite, `${label} trebuie să fie un număr.`)
    .refine((n) => n > 0, positiveMsg)
    .refine((n) => n <= max, `${label} nu poate depăși ${max.toLocaleString('ro-RO')}.`)
    .refine(hasMax2Decimals, `${label} poate avea maximum 2 zecimale.`);

export const id = (message) =>
  z.coerce.number({ error: message }).int(message).positive(message);

/** Array nevid de id-uri unice. */
export const categoryIds = z
  .array(id('Categorie invalidă.'), { error: 'Alege cel puțin o categorie.' })
  .min(1, 'Alege cel puțin o categorie.')
  .refine((ids) => new Set(ids).size === ids.length, 'O categorie a fost aleasă de mai multe ori.');

/** Pentru query string: "" se tratează ca lipsă. */
export const optionalQuery = (schema) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

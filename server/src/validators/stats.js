import { z } from 'zod';
import { isValidISODate } from '../utils/dates.js';

/** ?from=YYYY-MM-DD&to=YYYY-MM-DD, ambele obligatorii (folosit de /stats și /export/csv). */
export const rangeQuerySchema = z
  .object({
    from: z
      .string({ error: 'Data de început este obligatorie.' })
      .refine(isValidISODate, 'Data de început nu este validă.'),
    to: z
      .string({ error: 'Data de sfârșit este obligatorie.' })
      .refine(isValidISODate, 'Data de sfârșit nu este validă.'),
  })
  .refine((d) => d.from <= d.to, {
    message: 'Data de început trebuie să fie înainte de data de sfârșit.',
    path: ['from'],
  });

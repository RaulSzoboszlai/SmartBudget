import { ApiError } from '../utils/ApiError.js';

/**
 * Cheia din `fields` pentru o eroare zod: ultimul segment text din cale.
 *   ['amount'] -> 'amount', ['categoryIds', 2] -> 'categoryIds',
 *   ['recurring', 'nextDueDate'] -> 'nextDueDate' (așa o mapează formularul).
 */
function fieldKey(path) {
  const keys = path.filter((p) => typeof p === 'string');
  return keys.length > 0 ? keys[keys.length - 1] : '_';
}

/**
 * Validează req.body sau req.query cu o schemă zod.
 * - body: req.body devine datele curățate (trim, conversii, valori implicite)
 * - query: datele curățate ajung în req.validQuery (în Express 5 req.query e read-only)
 * La eșec: 400 cu primul mesaj pentru fiecare câmp.
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const input = source === 'query' ? req.query : req.body ?? {};
    const result = schema.safeParse(input);

    if (!result.success) {
      const fields = {};
      for (const issue of result.error.issues) {
        const key = fieldKey(issue.path);
        if (!fields[key]) fields[key] = issue.message;
      }
      const messages = Object.values(fields);
      const message = messages.length === 1 ? messages[0] : 'Verifică câmpurile formularului.';
      return next(new ApiError(400, message, fields));
    }

    if (source === 'query') {
      req.validQuery = result.data;
    } else {
      req.body = result.data;
    }
    next();
  };
}

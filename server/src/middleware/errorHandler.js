import { ApiError } from '../utils/ApiError.js';

function sendError(res, status, message, fields = {}) {
  const error = { message };
  if (fields && Object.keys(fields).length > 0) error.fields = fields;
  res.status(status).json({ error });
}

/** Rute necunoscute: 404 în formatul standard. */
export function notFound(req, res) {
  sendError(res, 404, 'Ruta nu există.');
}

/**
 * Transformă orice eroare în { error: { message, fields } }. Nu trimite niciodată stack trace-uri.
 */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof ApiError) {
    return sendError(res, err.status, err.message, err.fields);
  }

  // JSON invalid în body (generat de express.json()).
  if (err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Corpul cererii nu este un JSON valid.');
  }
  if (err.type === 'entity.too.large') {
    return sendError(res, 413, 'Cererea este prea mare.');
  }

  // Erori MySQL cunoscute.
  if (err.code === 'ER_DUP_ENTRY') {
    return sendError(res, 409, 'Înregistrarea există deja.');
  }
  if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
    return sendError(res, 409, 'Înregistrarea este folosită în altă parte și nu poate fi ștearsă.');
  }

  console.error(`[ERROR] ${req.method} ${req.originalUrl}`, err);
  return sendError(res, 500, 'A apărut o eroare pe server. Încearcă din nou.');
}

import { ApiError } from '../utils/ApiError.js';

/**
 * Se folosește după `auth`: requireRole('admin'). Pregătit pentru rutele /api/admin din etapa finală.
 */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'Nu ai drepturi pentru această acțiune.'));
    }
    next();
  };
}

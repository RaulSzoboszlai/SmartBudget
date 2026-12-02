/**
 * Trimite erorile din handler-ele async către errorHandler.
 * (Express 5 face asta și singur, dar wrapper-ul face intenția explicită.)
 */
export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

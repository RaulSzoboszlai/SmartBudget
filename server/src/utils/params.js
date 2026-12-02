import { ApiError } from './ApiError.js';

/** Id din URL (/:id). Un id invalid înseamnă tot „nu există” (404). */
export function parseId(value, notFoundMessage) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, notFoundMessage);
  }
  return id;
}

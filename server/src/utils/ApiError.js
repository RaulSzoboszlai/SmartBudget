/**
 * Eroare „așteptată”, cu cod HTTP și mesaj pentru utilizator.
 * errorHandler o transformă în { error: { message, fields } }.
 */
export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

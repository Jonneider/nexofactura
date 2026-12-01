export class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public details?: unknown,
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

export function notFound(entity: string): HttpError {
  return new HttpError(404, `${entity} no encontrado`)
}

export function badRequest(message: string, details?: unknown): HttpError {
  return new HttpError(400, message, details)
}

export function conflict(message: string): HttpError {
  return new HttpError(409, message)
}

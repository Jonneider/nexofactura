import { z } from 'zod'
import { badRequest } from '../lib/errors.js'

/** Valida con Zod y lanza un 400 con el detalle de los campos inválidos. */
export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw badRequest(
      'Datos inválidos',
      result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    )
  }
  return result.data
}

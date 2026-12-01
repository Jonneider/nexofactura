import Fastify, { type FastifyInstance } from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import { env } from './env.js'
import { HttpError } from './lib/errors.js'
import { authRoutes } from './routes/auth.js'
import { clientRoutes } from './routes/clients.js'
import { productRoutes } from './routes/products.js'
import { invoiceRoutes } from './routes/invoices.js'
import { dashboardRoutes } from './routes/dashboard.js'
import './types.js'

export interface BuildOptions {
  logger?: boolean
}

export async function buildApp(options: BuildOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({
    logger: options.logger ?? false,
    bodyLimit: 1024 * 1024,
  })

  const origins = env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((value) => value.trim())
  await app.register(cors, { origin: origins })

  await app.register(jwt, { secret: env.jwtSecret })

  app.decorate('authenticate', async (request, reply) => {
    try {
      await request.jwtVerify()
    } catch {
      return reply.code(401).send({ error: 'No autorizado. Inicia sesión nuevamente.' })
    }
  })

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof HttpError) {
      return reply.code(error.statusCode).send({ error: error.message, details: error.details })
    }
    const candidate = error as { statusCode?: number; message?: string }
    const statusCode = candidate.statusCode
    if (statusCode && statusCode >= 400 && statusCode < 500) {
      return reply.code(statusCode).send({ error: candidate.message ?? 'Solicitud inválida.' })
    }
    request.log.error(error)
    return reply.code(500).send({ error: 'Error interno del servidor.' })
  })

  app.setNotFoundHandler((request, reply) => {
    return reply.code(404).send({ error: `Ruta no encontrada: ${request.method} ${request.url}` })
  })

  app.get('/api/health', async () => ({
    status: 'ok',
    service: 'nexofactura-api',
    time: new Date().toISOString(),
  }))

  await app.register(authRoutes, { prefix: '/api/auth' })

  await app.register(
    async (api) => {
      api.addHook('preHandler', app.authenticate)
      await api.register(clientRoutes, { prefix: '/clients' })
      await api.register(productRoutes, { prefix: '/products' })
      await api.register(invoiceRoutes, { prefix: '/invoices' })
      await api.register(dashboardRoutes, { prefix: '/dashboard' })
    },
    { prefix: '/api' },
  )

  return app
}

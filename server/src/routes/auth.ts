import { randomUUID } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import { getDb } from '../db/database.js'
import { hashPassword, verifyPassword } from '../lib/password.js'
import { conflict, HttpError } from '../lib/errors.js'
import { parse } from '../lib/validate.js'
import { loginSchema, registerSchema } from '../schemas.js'
import type { UserRow } from '../db/rows.js'

function publicUser(row: UserRow) {
  return { id: row.id, name: row.name, email: row.email, role: row.role, createdAt: row.created_at }
}

export async function authRoutes(app: FastifyInstance) {
  app.post('/register', async (request, reply) => {
    const body = parse(registerSchema, request.body)
    const db = getDb()
    const email = body.email.toLowerCase()

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email)
    if (existing) throw conflict('Ya existe una cuenta con ese correo.')

    const row: UserRow = {
      id: randomUUID(),
      name: body.name.trim(),
      email,
      password_hash: hashPassword(body.password),
      role: 'admin',
      created_at: new Date().toISOString(),
    }

    db.prepare(
      'INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(row.id, row.name, row.email, row.password_hash, row.role, row.created_at)

    const token = app.jwt.sign({ sub: row.id, email: row.email, role: row.role, name: row.name })
    return reply.code(201).send({ token, user: publicUser(row) })
  })

  app.post('/login', async (request, reply) => {
    const body = parse(loginSchema, request.body)
    const db = getDb()
    const row = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(body.email.toLowerCase()) as unknown as UserRow | undefined

    if (!row || !verifyPassword(body.password, row.password_hash)) {
      throw new HttpError(401, 'Correo o contraseña incorrectos.')
    }

    const token = app.jwt.sign({ sub: row.id, email: row.email, role: row.role, name: row.name })
    return reply.send({ token, user: publicUser(row) })
  })

  app.get('/me', { preHandler: app.authenticate }, async (request) => {
    const db = getDb()
    const row = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(request.user.sub) as unknown as UserRow | undefined
    if (!row) throw new HttpError(401, 'Sesión inválida.')
    return { user: publicUser(row) }
  })
}

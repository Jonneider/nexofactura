import { randomUUID } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import { getDb } from '../db/database.js'
import { toClient } from '../db/mappers.js'
import type { ClientRow } from '../db/rows.js'
import { conflict, notFound } from '../lib/errors.js'
import { parse } from '../lib/validate.js'
import { clientSchema } from '../schemas.js'

const clientUpdateSchema = clientSchema.partial()

export async function clientRoutes(app: FastifyInstance) {
  app.get('/', async (request) => {
    const { q } = request.query as { q?: string }
    const db = getDb()
    const rows = q
      ? (db
          .prepare(
            `SELECT * FROM clients
             WHERE archived = 0 AND (name LIKE ? OR email LIKE ? OR tax_id LIKE ?)
             ORDER BY name COLLATE NOCASE`,
          )
          .all(`%${q}%`, `%${q}%`, `%${q}%`) as unknown as ClientRow[])
      : (db
          .prepare('SELECT * FROM clients WHERE archived = 0 ORDER BY name COLLATE NOCASE')
          .all() as unknown as ClientRow[])
    return { data: rows.map(toClient) }
  })

  app.get('/:id', async (request) => {
    const { id } = request.params as { id: string }
    const row = getDb().prepare('SELECT * FROM clients WHERE id = ?').get(id) as unknown as
      | ClientRow
      | undefined
    if (!row) throw notFound('Cliente')
    return { data: toClient(row) }
  })

  app.post('/', async (request, reply) => {
    const body = parse(clientSchema, request.body)
    const db = getDb()
    const now = new Date().toISOString()

    const duplicate = db
      .prepare('SELECT id FROM clients WHERE lower(name) = lower(?) AND archived = 0')
      .get(body.name.trim())
    if (duplicate) throw conflict('Ya existe un cliente con ese nombre.')

    const row: ClientRow = {
      id: randomUUID(),
      name: body.name.trim(),
      tax_id: body.taxId?.trim() || null,
      email: body.email?.trim() || null,
      phone: body.phone?.trim() || null,
      address: body.address?.trim() || null,
      city: body.city?.trim() || null,
      notes: body.notes?.trim() || null,
      archived: 0,
      created_at: now,
      updated_at: now,
    }

    db.prepare(
      `INSERT INTO clients (id, name, tax_id, email, phone, address, city, notes, archived, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      row.id,
      row.name,
      row.tax_id,
      row.email,
      row.phone,
      row.address,
      row.city,
      row.notes,
      row.archived,
      row.created_at,
      row.updated_at,
    )

    return reply.code(201).send({ data: toClient(row) })
  })

  app.patch('/:id', async (request) => {
    const { id } = request.params as { id: string }
    const body = parse(clientUpdateSchema, request.body)
    const db = getDb()
    const current = db.prepare('SELECT * FROM clients WHERE id = ?').get(id) as unknown as
      | ClientRow
      | undefined
    if (!current) throw notFound('Cliente')

    const merged: ClientRow = {
      ...current,
      name: body.name?.trim() ?? current.name,
      tax_id: body.taxId !== undefined ? body.taxId?.trim() || null : current.tax_id,
      email: body.email !== undefined ? body.email?.trim() || null : current.email,
      phone: body.phone !== undefined ? body.phone?.trim() || null : current.phone,
      address: body.address !== undefined ? body.address?.trim() || null : current.address,
      city: body.city !== undefined ? body.city?.trim() || null : current.city,
      notes: body.notes !== undefined ? body.notes?.trim() || null : current.notes,
      updated_at: new Date().toISOString(),
    }

    db.prepare(
      `UPDATE clients SET name = ?, tax_id = ?, email = ?, phone = ?, address = ?, city = ?, notes = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      merged.name,
      merged.tax_id,
      merged.email,
      merged.phone,
      merged.address,
      merged.city,
      merged.notes,
      merged.updated_at,
      id,
    )

    return { data: toClient(merged) }
  })

  app.delete('/:id', async (request) => {
    const { id } = request.params as { id: string }
    const db = getDb()
    const current = db.prepare('SELECT * FROM clients WHERE id = ?').get(id) as unknown as
      | ClientRow
      | undefined
    if (!current) throw notFound('Cliente')

    const invoices = db
      .prepare('SELECT COUNT(*) AS total FROM invoices WHERE client_id = ?')
      .get(id) as unknown as { total: number }
    if (invoices.total > 0) {
      throw conflict(
        `No se puede archivar el cliente: tiene ${invoices.total} factura(s) asociada(s).`,
      )
    }

    db.prepare('UPDATE clients SET archived = 1, updated_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      id,
    )
    return { ok: true }
  })
}

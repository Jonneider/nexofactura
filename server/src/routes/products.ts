import { randomUUID } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import { getDb } from '../db/database.js'
import { toProduct } from '../db/mappers.js'
import type { ProductRow } from '../db/rows.js'
import { conflict, notFound } from '../lib/errors.js'
import { parse } from '../lib/validate.js'
import { productSchema } from '../schemas.js'

const productUpdateSchema = productSchema.partial()

export async function productRoutes(app: FastifyInstance) {
  app.get('/', async (request) => {
    const { q, active } = request.query as { q?: string; active?: string }
    const db = getDb()
    const clauses: string[] = []
    const params: Array<string | number> = []

    if (q) {
      clauses.push('(name LIKE ? OR sku LIKE ? OR description LIKE ?)')
      params.push(`%${q}%`, `%${q}%`, `%${q}%`)
    }
    if (active === 'true') clauses.push('active = 1')
    if (active === 'false') clauses.push('active = 0')

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
    const rows = db
      .prepare(`SELECT * FROM products ${where} ORDER BY name COLLATE NOCASE`)
      .all(...params) as unknown as ProductRow[]

    return { data: rows.map(toProduct) }
  })

  app.get('/:id', async (request) => {
    const { id } = request.params as { id: string }
    const row = getDb().prepare('SELECT * FROM products WHERE id = ?').get(id) as unknown as
      | ProductRow
      | undefined
    if (!row) throw notFound('Producto')
    return { data: toProduct(row) }
  })

  app.post('/', async (request, reply) => {
    const body = parse(productSchema, request.body)
    const db = getDb()
    const now = new Date().toISOString()

    const duplicate = db.prepare('SELECT id FROM products WHERE upper(sku) = upper(?)').get(body.sku.trim())
    if (duplicate) throw conflict('Ya existe un producto con ese SKU.')

    const row: ProductRow = {
      id: randomUUID(),
      sku: body.sku.trim().toUpperCase(),
      name: body.name.trim(),
      description: body.description?.trim() || null,
      unit: body.unit.trim(),
      unit_price: body.unitPrice,
      tax_rate: body.taxRate,
      active: body.active ? 1 : 0,
      created_at: now,
      updated_at: now,
    }

    db.prepare(
      `INSERT INTO products (id, sku, name, description, unit, unit_price, tax_rate, active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      row.id,
      row.sku,
      row.name,
      row.description,
      row.unit,
      row.unit_price,
      row.tax_rate,
      row.active,
      row.created_at,
      row.updated_at,
    )

    return reply.code(201).send({ data: toProduct(row) })
  })

  app.patch('/:id', async (request) => {
    const { id } = request.params as { id: string }
    const body = parse(productUpdateSchema, request.body)
    const db = getDb()
    const current = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as unknown as
      | ProductRow
      | undefined
    if (!current) throw notFound('Producto')

    const merged: ProductRow = {
      ...current,
      sku: body.sku?.trim().toUpperCase() ?? current.sku,
      name: body.name?.trim() ?? current.name,
      description:
        body.description !== undefined ? body.description?.trim() || null : current.description,
      unit: body.unit?.trim() ?? current.unit,
      unit_price: body.unitPrice ?? current.unit_price,
      tax_rate: body.taxRate ?? current.tax_rate,
      active: body.active === undefined ? current.active : body.active ? 1 : 0,
      updated_at: new Date().toISOString(),
    }

    db.prepare(
      `UPDATE products SET sku = ?, name = ?, description = ?, unit = ?, unit_price = ?, tax_rate = ?, active = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      merged.sku,
      merged.name,
      merged.description,
      merged.unit,
      merged.unit_price,
      merged.tax_rate,
      merged.active,
      merged.updated_at,
      id,
    )

    return { data: toProduct(merged) }
  })

  app.delete('/:id', async (request) => {
    const { id } = request.params as { id: string }
    const db = getDb()
    const current = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as unknown as
      | ProductRow
      | undefined
    if (!current) throw notFound('Producto')

    db.prepare('UPDATE products SET active = 0, updated_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      id,
    )
    return { ok: true }
  })
}

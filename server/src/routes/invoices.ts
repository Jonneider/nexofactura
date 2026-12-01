import { randomUUID } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import { getDb, transaction } from '../db/database.js'
import { toInvoice, toInvoiceItem } from '../db/mappers.js'
import type { ClientRow, InvoiceItemRow, InvoiceRow } from '../db/rows.js'
import {
  canTransition,
  computeLine,
  computeTotals,
  formatInvoiceNumber,
  isEditable,
  parseSequence,
  type InvoiceStatus,
} from '../domain/invoice.js'
import { buildInvoicePdf } from '../lib/pdf.js'
import { conflict, notFound } from '../lib/errors.js'
import { parse } from '../lib/validate.js'
import { invoiceFilterSchema, invoiceSchema, type InvoiceInput } from '../schemas.js'

type InvoiceWithClient = InvoiceRow & { client_name: string; item_count: number }

function loadInvoice(id: string) {
  const db = getDb()
  const row = db
    .prepare(
      `SELECT i.*, c.name AS client_name,
              (SELECT COUNT(*) FROM invoice_items it WHERE it.invoice_id = i.id) AS item_count
       FROM invoices i JOIN clients c ON c.id = i.client_id
       WHERE i.id = ?`,
    )
    .get(id) as unknown as InvoiceWithClient | undefined

  if (!row) throw notFound('Factura')

  const items = db
    .prepare('SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY position')
    .all(id) as unknown as InvoiceItemRow[]

  return {
    ...toInvoice(row, { clientName: row.client_name, itemCount: row.item_count }),
    items: items.map(toInvoiceItem),
  }
}

function insertItems(invoiceId: string, input: InvoiceInput) {
  const db = getDb()
  const statement = db.prepare(
    `INSERT INTO invoice_items
      (id, invoice_id, product_id, description, quantity, unit_price, tax_rate, line_subtotal, line_tax, line_total, position)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
  input.items.forEach((item, index) => {
    const totals = computeLine(item)
    statement.run(
      randomUUID(),
      invoiceId,
      item.productId ?? null,
      item.description.trim(),
      item.quantity,
      item.unitPrice,
      item.taxRate,
      totals.lineSubtotal,
      totals.lineTax,
      totals.lineTotal,
      index,
    )
  })
}

function requireStatus(row: InvoiceRow, target: InvoiceStatus, action: string) {
  if (!canTransition(row.status as InvoiceStatus, target)) {
    throw conflict(`No se puede ${action} una factura en estado "${row.status}".`)
  }
}

export async function invoiceRoutes(app: FastifyInstance) {
  app.get('/', async (request) => {
    const filters = parse(invoiceFilterSchema, request.query)
    const db = getDb()
    const clauses: string[] = []
    const params: Array<string | number> = []

    if (filters.status) {
      clauses.push('i.status = ?')
      params.push(filters.status)
    }
    if (filters.clientId) {
      clauses.push('i.client_id = ?')
      params.push(filters.clientId)
    }
    if (filters.q) {
      clauses.push('(i.number LIKE ? OR c.name LIKE ?)')
      params.push(`%${filters.q}%`, `%${filters.q}%`)
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
    const rows = db
      .prepare(
        `SELECT i.*, c.name AS client_name,
                (SELECT COUNT(*) FROM invoice_items it WHERE it.invoice_id = i.id) AS item_count
         FROM invoices i JOIN clients c ON c.id = i.client_id
         ${where}
         ORDER BY i.issue_date DESC, i.created_at DESC`,
      )
      .all(...params) as unknown as InvoiceWithClient[]

    return {
      data: rows.map((row) => toInvoice(row, { clientName: row.client_name, itemCount: row.item_count })),
    }
  })

  app.get('/:id', async (request) => {
    const { id } = request.params as { id: string }
    return { data: loadInvoice(id) }
  })

  app.post('/', async (request, reply) => {
    const body = parse(invoiceSchema, request.body)
    const db = getDb()
    const client = db.prepare('SELECT id FROM clients WHERE id = ?').get(body.clientId)
    if (!client) throw notFound('Cliente')

    const id = randomUUID()
    const now = new Date().toISOString()
    const totals = computeTotals(body.items)

    transaction(() => {
      db.prepare(
        `INSERT INTO invoices
          (id, number, client_id, status, issue_date, due_date, currency, notes, subtotal, tax_total, total, created_at, updated_at)
         VALUES (?, NULL, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        body.clientId,
        body.issueDate,
        body.dueDate ?? null,
        body.currency.toUpperCase(),
        body.notes?.trim() || null,
        totals.subtotal,
        totals.taxTotal,
        totals.total,
        now,
        now,
      )
      insertItems(id, body)
    })

    return reply.code(201).send({ data: loadInvoice(id) })
  })

  app.patch('/:id', async (request) => {
    const { id } = request.params as { id: string }
    const body = parse(invoiceSchema, request.body)
    const db = getDb()
    const current = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id) as unknown as
      | InvoiceRow
      | undefined
    if (!current) throw notFound('Factura')
    if (!isEditable(current.status as InvoiceStatus)) {
      throw conflict('Solo se pueden editar facturas en borrador.')
    }

    const totals = computeTotals(body.items)

    transaction(() => {
      db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(id)
      db.prepare(
        `UPDATE invoices SET client_id = ?, issue_date = ?, due_date = ?, currency = ?, notes = ?,
           subtotal = ?, tax_total = ?, total = ?, updated_at = ?
         WHERE id = ?`,
      ).run(
        body.clientId,
        body.issueDate,
        body.dueDate ?? null,
        body.currency.toUpperCase(),
        body.notes?.trim() || null,
        totals.subtotal,
        totals.taxTotal,
        totals.total,
        new Date().toISOString(),
        id,
      )
      insertItems(id, body)
    })

    return { data: loadInvoice(id) }
  })

  app.post('/:id/issue', async (request) => {
    const { id } = request.params as { id: string }
    const db = getDb()

    transaction(() => {
      const row = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id) as unknown as
        | InvoiceRow
        | undefined
      if (!row) throw notFound('Factura')
      requireStatus(row, 'issued', 'emitir')

      const year = Number(row.issue_date.slice(0, 4))
      const last = db
        .prepare('SELECT number FROM invoices WHERE number LIKE ? ORDER BY number DESC LIMIT 1')
        .get(`FAC-${year}-%`) as unknown as { number: string } | undefined
      const number = formatInvoiceNumber(year, parseSequence(last?.number) + 1)
      const now = new Date().toISOString()

      db.prepare('UPDATE invoices SET number = ?, status = ?, issued_at = ?, updated_at = ? WHERE id = ?').run(
        number,
        'issued',
        now,
        now,
        id,
      )
    })

    return { data: loadInvoice(id) }
  })

  app.post('/:id/pay', async (request) => {
    const { id } = request.params as { id: string }
    const db = getDb()
    const row = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id) as unknown as
      | InvoiceRow
      | undefined
    if (!row) throw notFound('Factura')
    requireStatus(row, 'paid', 'pagar')

    const now = new Date().toISOString()
    db.prepare('UPDATE invoices SET status = ?, paid_at = ?, updated_at = ? WHERE id = ?').run(
      'paid',
      now,
      now,
      id,
    )
    return { data: loadInvoice(id) }
  })

  app.post('/:id/void', async (request) => {
    const { id } = request.params as { id: string }
    const db = getDb()
    const row = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id) as unknown as
      | InvoiceRow
      | undefined
    if (!row) throw notFound('Factura')
    requireStatus(row, 'void', 'anular')

    const now = new Date().toISOString()
    db.prepare('UPDATE invoices SET status = ?, voided_at = ?, updated_at = ? WHERE id = ?').run(
      'void',
      now,
      now,
      id,
    )
    return { data: loadInvoice(id) }
  })

  app.delete('/:id', async (request) => {
    const { id } = request.params as { id: string }
    const db = getDb()
    const row = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id) as unknown as
      | InvoiceRow
      | undefined
    if (!row) throw notFound('Factura')
    if (!isEditable(row.status as InvoiceStatus)) {
      throw conflict('Solo se pueden eliminar facturas en borrador.')
    }
    db.prepare('DELETE FROM invoices WHERE id = ?').run(id)
    return { ok: true }
  })

  app.get('/:id/pdf', async (request, reply) => {
    const { id } = request.params as { id: string }
    const invoice = loadInvoice(id)
    const client = getDb().prepare('SELECT * FROM clients WHERE id = ?').get(invoice.clientId) as unknown as
      | ClientRow
      | undefined

    const pdf = await buildInvoicePdf({
      number: invoice.number,
      status: invoice.status,
      issueDate: invoice.issueDate,
      dueDate: invoice.dueDate,
      currency: invoice.currency,
      notes: invoice.notes,
      subtotal: invoice.subtotal,
      taxTotal: invoice.taxTotal,
      total: invoice.total,
      client: {
        name: client?.name ?? invoice.clientName ?? 'Cliente',
        taxId: client?.tax_id ?? null,
        email: client?.email ?? null,
        address: client?.address ?? null,
        city: client?.city ?? null,
      },
      items: invoice.items.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        taxRate: item.taxRate,
        lineSubtotal: item.lineSubtotal,
        lineTax: item.lineTax,
        lineTotal: item.lineTotal,
      })),
    })

    return reply
      .header('Content-Type', 'application/pdf')
      .header('Content-Disposition', `inline; filename="${invoice.number ?? 'borrador'}.pdf"`)
      .send(pdf)
  })
}

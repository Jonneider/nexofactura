import type { FastifyInstance } from 'fastify'
import { getDb } from '../db/database.js'

function scalar(sql: string, params: Array<string | number> = []): number {
  const row = getDb().prepare(sql).get(...params) as unknown as { value: number } | undefined
  return Number(row?.value ?? 0)
}

export async function dashboardRoutes(app: FastifyInstance) {
  app.get('/summary', async () => {
    const db = getDb()
    const month = new Date().toISOString().slice(0, 7)

    const billedThisMonth = scalar(
      "SELECT COALESCE(SUM(total), 0) AS value FROM invoices WHERE status IN ('issued','paid') AND substr(issue_date, 1, 7) = ?",
      [month],
    )
    const paidThisMonth = scalar(
      "SELECT COALESCE(SUM(total), 0) AS value FROM invoices WHERE status = 'paid' AND substr(issue_date, 1, 7) = ?",
      [month],
    )
    const outstanding = scalar(
      "SELECT COALESCE(SUM(total), 0) AS value FROM invoices WHERE status = 'issued'",
    )
    const outstandingCount = scalar(
      "SELECT COUNT(*) AS value FROM invoices WHERE status = 'issued'",
    )
    const drafts = scalar("SELECT COUNT(*) AS value FROM invoices WHERE status = 'draft'")
    const clients = scalar('SELECT COUNT(*) AS value FROM clients WHERE archived = 0')
    const products = scalar('SELECT COUNT(*) AS value FROM products WHERE active = 1')

    const monthlyRows = db
      .prepare(
        `SELECT substr(issue_date, 1, 7) AS month,
                COALESCE(SUM(total), 0) AS total,
                COUNT(*) AS count
         FROM invoices
         WHERE status IN ('issued','paid')
         GROUP BY month
         ORDER BY month DESC
         LIMIT 6`,
      )
      .all() as unknown as Array<{ month: string; total: number; count: number }>

    const topProducts = db
      .prepare(
        `SELECT it.description,
                SUM(it.line_total) AS total,
                SUM(it.quantity) AS quantity
         FROM invoice_items it
         JOIN invoices i ON i.id = it.invoice_id
         WHERE i.status IN ('issued','paid')
         GROUP BY it.description
         ORDER BY total DESC
         LIMIT 5`,
      )
      .all() as unknown as Array<{ description: string; total: number; quantity: number }>

    const recent = db
      .prepare(
        `SELECT i.id, i.number, i.status, i.issue_date, i.total, i.currency, c.name AS client_name
         FROM invoices i JOIN clients c ON c.id = i.client_id
         ORDER BY i.created_at DESC
         LIMIT 6`,
      )
      .all() as unknown as Array<{
      id: string
      number: string | null
      status: string
      issue_date: string
      total: number
      currency: string
      client_name: string
    }>

    return {
      data: {
        month,
        billedThisMonth,
        paidThisMonth,
        outstanding,
        outstandingCount,
        drafts,
        clients,
        products,
        monthly: monthlyRows.reverse().map((row) => ({
          month: row.month,
          total: row.total,
          count: row.count,
        })),
        topProducts: topProducts.map((row) => ({
          description: row.description,
          total: row.total,
          quantity: row.quantity,
        })),
        recent: recent.map((row) => ({
          id: row.id,
          number: row.number,
          status: row.status,
          issueDate: row.issue_date,
          total: row.total,
          currency: row.currency,
          clientName: row.client_name,
        })),
      },
    }
  })
}

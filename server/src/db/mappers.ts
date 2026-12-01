import type { ClientRow, InvoiceItemRow, InvoiceRow, ProductRow } from './rows.js'

export function toClient(row: ClientRow) {
  return {
    id: row.id,
    name: row.name,
    taxId: row.tax_id,
    email: row.email,
    phone: row.phone,
    address: row.address,
    city: row.city,
    notes: row.notes,
    archived: Boolean(row.archived),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function toProduct(row: ProductRow) {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    description: row.description,
    unit: row.unit,
    unitPrice: row.unit_price,
    taxRate: row.tax_rate,
    active: Boolean(row.active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function toInvoiceItem(row: InvoiceItemRow) {
  return {
    id: row.id,
    productId: row.product_id,
    description: row.description,
    quantity: row.quantity,
    unitPrice: row.unit_price,
    taxRate: row.tax_rate,
    lineSubtotal: row.line_subtotal,
    lineTax: row.line_tax,
    lineTotal: row.line_total,
    position: row.position,
  }
}

export function toInvoice(row: InvoiceRow, extras?: { clientName?: string; itemCount?: number }) {
  return {
    id: row.id,
    number: row.number,
    clientId: row.client_id,
    clientName: extras?.clientName ?? null,
    status: row.status,
    issueDate: row.issue_date,
    dueDate: row.due_date,
    currency: row.currency,
    notes: row.notes,
    subtotal: row.subtotal,
    taxTotal: row.tax_total,
    total: row.total,
    itemCount: extras?.itemCount ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    issuedAt: row.issued_at,
    paidAt: row.paid_at,
    voidedAt: row.voided_at,
  }
}

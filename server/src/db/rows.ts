export interface UserRow {
  id: string
  name: string
  email: string
  password_hash: string
  role: string
  created_at: string
}

export interface ClientRow {
  id: string
  name: string
  tax_id: string | null
  email: string | null
  phone: string | null
  address: string | null
  city: string | null
  notes: string | null
  archived: number
  created_at: string
  updated_at: string
}

export interface ProductRow {
  id: string
  sku: string
  name: string
  description: string | null
  unit: string
  unit_price: number
  tax_rate: number
  active: number
  created_at: string
  updated_at: string
}

export interface InvoiceRow {
  id: string
  number: string | null
  client_id: string
  status: string
  issue_date: string
  due_date: string | null
  currency: string
  notes: string | null
  subtotal: number
  tax_total: number
  total: number
  created_at: string
  updated_at: string
  issued_at: string | null
  paid_at: string | null
  voided_at: string | null
}

export interface InvoiceItemRow {
  id: string
  invoice_id: string
  product_id: string | null
  description: string
  quantity: number
  unit_price: number
  tax_rate: number
  line_subtotal: number
  line_tax: number
  line_total: number
  position: number
}

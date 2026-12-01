export type InvoiceStatus = 'draft' | 'issued' | 'paid' | 'void'

export interface User {
  id: string
  name: string
  email: string
  role: string
  createdAt?: string
}

export interface Client {
  id: string
  name: string
  taxId: string | null
  email: string | null
  phone: string | null
  address: string | null
  city: string | null
  notes: string | null
  archived: boolean
  createdAt: string
  updatedAt: string
}

export interface Product {
  id: string
  sku: string
  name: string
  description: string | null
  unit: string
  unitPrice: number
  taxRate: number
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface InvoiceItem {
  id: string
  productId: string | null
  description: string
  quantity: number
  unitPrice: number
  taxRate: number
  lineSubtotal: number
  lineTax: number
  lineTotal: number
  position: number
}

export interface Invoice {
  id: string
  number: string | null
  clientId: string
  clientName: string | null
  status: InvoiceStatus
  issueDate: string
  dueDate: string | null
  currency: string
  notes: string | null
  subtotal: number
  taxTotal: number
  total: number
  itemCount: number
  createdAt: string
  updatedAt: string
  issuedAt: string | null
  paidAt: string | null
  voidedAt: string | null
  items?: InvoiceItem[]
}

export interface InvoiceItemInput {
  productId?: string | null
  description: string
  quantity: number
  unitPrice: number
  taxRate: number
}

export interface InvoiceInput {
  clientId: string
  issueDate: string
  dueDate?: string | null
  currency: string
  notes?: string | null
  items: InvoiceItemInput[]
}

export interface ClientInput {
  name: string
  taxId?: string | null
  email?: string | null
  phone?: string | null
  address?: string | null
  city?: string | null
  notes?: string | null
}

export interface ProductInput {
  sku: string
  name: string
  description?: string | null
  unit: string
  unitPrice: number
  taxRate: number
  active: boolean
}

export interface MonthlyPoint {
  month: string
  total: number
  count: number
}

export interface DashboardSummary {
  month: string
  billedThisMonth: number
  paidThisMonth: number
  outstanding: number
  outstandingCount: number
  drafts: number
  clients: number
  products: number
  monthly: MonthlyPoint[]
  topProducts: Array<{ description: string; total: number; quantity: number }>
  recent: Array<{
    id: string
    number: string | null
    status: InvoiceStatus
    issueDate: string
    total: number
    currency: string
    clientName: string
  }>
}

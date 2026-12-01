import { demoApi } from './demo'
import type {
  Client,
  ClientInput,
  DashboardSummary,
  Invoice,
  InvoiceInput,
  Product,
  ProductInput,
  User,
} from './types'

const DEMO = import.meta.env.VITE_DEMO === '1'
const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api'
const TOKEN_KEY = 'nexofactura-token'
const DEMO_SESSION_KEY = 'nexofactura-demo-session'

export class ApiError extends Error {
  constructor(
    message: string,
    public details?: Array<{ path: string; message: string }>,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

function token(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('content-type', 'application/json')
  const current = token()
  if (current) headers.set('authorization', `Bearer ${current}`)

  let response: Response
  try {
    response = await fetch(`${BASE}${path}`, { ...init, headers })
  } catch {
    throw new ApiError('No se pudo conectar con la API. Revisa que el servidor esté en ejecución.')
  }

  const body = (await response.json().catch(() => null)) as
    | { error?: string; details?: Array<{ path: string; message: string }>; data?: unknown }
    | null

  if (!response.ok) {
    throw new ApiError(body?.error ?? `Error ${response.status}`, body?.details)
  }
  return body as T
}

export const api = {
  isDemo: DEMO,

  hasSession(): boolean {
    return DEMO
      ? Boolean(localStorage.getItem(DEMO_SESSION_KEY))
      : Boolean(localStorage.getItem(TOKEN_KEY))
  },

  async login(email: string, password: string): Promise<User> {
    if (DEMO) {
      const result = await demoApi.login(email, password)
      return result.user
    }
    const result = await request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    localStorage.setItem(TOKEN_KEY, result.token)
    return result.user
  },

  async register(input: { name: string; email: string; password: string }): Promise<User> {
    if (DEMO) {
      const result = await demoApi.register(input)
      return result.user
    }
    const result = await request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    localStorage.setItem(TOKEN_KEY, result.token)
    return result.user
  },

  async me(): Promise<User> {
    if (DEMO) return demoApi.me()
    const result = await request<{ user: User }>('/auth/me')
    return result.user
  },

  logout(): void {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(DEMO_SESSION_KEY)
  },

  // ---------- Clientes ----------
  async listClients(q?: string): Promise<Client[]> {
    if (DEMO) return demoApi.listClients(q)
    const query = q ? `?q=${encodeURIComponent(q)}` : ''
    const result = await request<{ data: Client[] }>(`/clients${query}`)
    return result.data
  },

  async createClient(input: ClientInput): Promise<Client> {
    if (DEMO) return demoApi.createClient(input)
    const result = await request<{ data: Client }>('/clients', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return result.data
  },

  async updateClient(id: string, input: Partial<ClientInput>): Promise<Client> {
    if (DEMO) return demoApi.updateClient(id, input)
    const result = await request<{ data: Client }>(`/clients/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
    return result.data
  },

  async deleteClient(id: string): Promise<void> {
    if (DEMO) return demoApi.deleteClient(id)
    await request(`/clients/${id}`, { method: 'DELETE' })
  },

  // ---------- Productos ----------
  async listProducts(q?: string): Promise<Product[]> {
    if (DEMO) return demoApi.listProducts(q)
    const query = q ? `?q=${encodeURIComponent(q)}` : ''
    const result = await request<{ data: Product[] }>(`/products${query}`)
    return result.data
  },

  async createProduct(input: ProductInput): Promise<Product> {
    if (DEMO) return demoApi.createProduct(input)
    const result = await request<{ data: Product }>('/products', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return result.data
  },

  async updateProduct(id: string, input: Partial<ProductInput>): Promise<Product> {
    if (DEMO) return demoApi.updateProduct(id, input)
    const result = await request<{ data: Product }>(`/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
    return result.data
  },

  async deleteProduct(id: string): Promise<void> {
    if (DEMO) return demoApi.deleteProduct(id)
    await request(`/products/${id}`, { method: 'DELETE' })
  },

  // ---------- Facturas ----------
  async listInvoices(filters: { status?: string; q?: string } = {}): Promise<Invoice[]> {
    if (DEMO) return demoApi.listInvoices(filters)
    const params = new URLSearchParams()
    if (filters.status) params.set('status', filters.status)
    if (filters.q) params.set('q', filters.q)
    const query = params.size ? `?${params.toString()}` : ''
    const result = await request<{ data: Invoice[] }>(`/invoices${query}`)
    return result.data
  },

  async getInvoice(id: string): Promise<Invoice> {
    if (DEMO) return demoApi.getInvoice(id)
    const result = await request<{ data: Invoice }>(`/invoices/${id}`)
    return result.data
  },

  async createInvoice(input: InvoiceInput): Promise<Invoice> {
    if (DEMO) return demoApi.createInvoice(input)
    const result = await request<{ data: Invoice }>('/invoices', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return result.data
  },

  async updateInvoice(id: string, input: InvoiceInput): Promise<Invoice> {
    if (DEMO) return demoApi.updateInvoice(id, input)
    const result = await request<{ data: Invoice }>(`/invoices/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
    return result.data
  },

  async issueInvoice(id: string): Promise<Invoice> {
    if (DEMO) return demoApi.issueInvoice(id)
    const result = await request<{ data: Invoice }>(`/invoices/${id}/issue`, { method: 'POST' })
    return result.data
  },

  async payInvoice(id: string): Promise<Invoice> {
    if (DEMO) return demoApi.payInvoice(id)
    const result = await request<{ data: Invoice }>(`/invoices/${id}/pay`, { method: 'POST' })
    return result.data
  },

  async voidInvoice(id: string): Promise<Invoice> {
    if (DEMO) return demoApi.voidInvoice(id)
    const result = await request<{ data: Invoice }>(`/invoices/${id}/void`, { method: 'POST' })
    return result.data
  },

  async deleteInvoice(id: string): Promise<void> {
    if (DEMO) return demoApi.deleteInvoice(id)
    await request(`/invoices/${id}`, { method: 'DELETE' })
  },

  async dashboard(): Promise<DashboardSummary> {
    if (DEMO) return demoApi.dashboard()
    const result = await request<{ data: DashboardSummary }>('/dashboard/summary')
    return result.data
  },

  /** Descarga el PDF. En modo demo usa el diálogo de impresión del navegador. */
  async downloadPdf(id: string, filename: string): Promise<boolean> {
    if (DEMO) {
      window.print()
      return false
    }
    const response = await fetch(`${BASE}/invoices/${id}/pdf`, {
      headers: { authorization: `Bearer ${token() ?? ''}` },
    })
    if (!response.ok) throw new ApiError('No se pudo generar el PDF.')
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.click()
    URL.revokeObjectURL(url)
    return true
  },

  resetDemo(): void {
    if (!DEMO) return
    localStorage.removeItem('nexofactura-demo-v1')
    localStorage.removeItem(DEMO_SESSION_KEY)
  },
}

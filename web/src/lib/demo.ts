import {
  computeLine,
  computeTotals,
  formatInvoiceNumber,
  parseSequence,
} from './money'
import type {
  Client,
  ClientInput,
  DashboardSummary,
  Invoice,
  InvoiceInput,
  InvoiceStatus,
  Product,
  ProductInput,
  User,
} from './types'

const STORAGE_KEY = 'nexofactura-demo-v1'
const SESSION_KEY = 'nexofactura-demo-session'

interface DemoUser extends User {
  password: string
}

interface DemoState {
  users: DemoUser[]
  clients: Client[]
  products: Product[]
  invoices: Invoice[]
  sequences: Record<string, number>
}

function nowISO(): string {
  return new Date().toISOString()
}

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`
}

function save(state: DemoState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

function load(): DemoState {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw) {
    try {
      return JSON.parse(raw) as DemoState
    } catch {
      // datos corruptos: se regeneran
    }
  }
  const state = seed()
  save(state)
  return state
}

const CLIENT_SEED: Array<Omit<Client, 'archived' | 'createdAt' | 'updatedAt'>> = [
  {
    id: 'cli-aurora',
    name: 'Estudio Aurora C.A.',
    taxId: 'J-40112233-4',
    email: 'compras@estudioaurora.com',
    phone: '+58 212 555 1201',
    address: 'Torre Delta, piso 6, Chacao',
    city: 'Caracas',
    notes: null,
  },
  {
    id: 'cli-merida',
    name: 'Grupo Mérida Servicios',
    taxId: 'J-30998877-1',
    email: 'admin@grupomerida.com',
    phone: '+58 274 555 3302',
    address: 'Av. Las Américas, edificio Centro',
    city: 'Mérida',
    notes: null,
  },
  {
    id: 'cli-technorte',
    name: 'TechNorte S.A.',
    taxId: 'J-41223344-5',
    email: 'finanzas@technorte.io',
    phone: '+58 261 555 8810',
    address: 'Calle 77 con Av. 5, local 4',
    city: 'Maracaibo',
    notes: null,
  },
  {
    id: 'cli-semilla',
    name: 'Fundación Semilla',
    taxId: 'J-29887766-0',
    email: 'proyectos@fundacionsemilla.org',
    phone: '+58 241 555 4477',
    address: 'Av. Bolívar Norte, galpón 12',
    city: 'Valencia',
    notes: null,
  },
  {
    id: 'cli-sanrafael',
    name: 'Clínica San Rafael',
    taxId: 'J-40556677-8',
    email: 'gerencia@clinicasanrafael.com',
    phone: '+58 251 555 9020',
    address: 'Carrera 19, entre calles 8 y 9',
    city: 'Barquisimeto',
    notes: null,
  },
  {
    id: 'cli-medina',
    name: 'Laura Medina',
    taxId: 'V-18765432',
    email: 'laura.medina@gmail.com',
    phone: '+58 414 555 7711',
    address: 'Res. Los Olivos, torre B, apto 3C',
    city: 'Guatire',
    notes: null,
  },
]

const PRODUCT_SEED: Array<Omit<Product, 'active' | 'createdAt' | 'updatedAt'>> = [
  { id: 'prd-web', sku: 'DIS-WEB', name: 'Diseño de sitio web', description: 'Diseño y maquetación responsive.', unit: 'proyecto', unitPrice: 85_000, taxRate: 1600 },
  { id: 'prd-api', sku: 'DES-API', name: 'Desarrollo de API REST', description: 'Endpoints, validación y pruebas.', unit: 'hora', unitPrice: 3_500, taxRate: 1600 },
  { id: 'prd-soporte', sku: 'SOP-MEN', name: 'Soporte mensual', description: 'Mantenimiento correctivo y evolutivo.', unit: 'mes', unitPrice: 12_000, taxRate: 1600 },
  { id: 'prd-ux', sku: 'AUD-UX', name: 'Auditoría UX', description: 'Evaluación heurística y plan de mejoras.', unit: 'informe', unitPrice: 25_000, taxRate: 1600 },
  { id: 'prd-arq', sku: 'CON-ARQ', name: 'Consultoría de arquitectura', description: 'Revisión de arquitectura y lineamientos.', unit: 'hora', unitPrice: 5_000, taxRate: 1600 },
  { id: 'prd-cap', sku: 'CAP-TAL', name: 'Capacitación técnica', description: 'Formación para el equipo del cliente.', unit: 'sesión', unitPrice: 8_000, taxRate: 1600 },
  { id: 'prd-saas', sku: 'LIC-SAAS', name: 'Licencia SaaS anual', description: 'Suscripción anual a la plataforma.', unit: 'año', unitPrice: 48_000, taxRate: 1600 },
  { id: 'prd-mant', sku: 'MANT-SRV', name: 'Mantenimiento de servidores', description: 'Monitoreo, actualizaciones y respaldos.', unit: 'mes', unitPrice: 9_000, taxRate: 800 },
]

function seed(): DemoState {
  const stamp = nowISO()
  const now = new Date()
  const users: DemoUser[] = [
    {
      id: 'usr-demo',
      name: 'Jonneider Almeida',
      email: 'admin@nexofactura.app',
      password: 'demo1234',
      role: 'admin',
      createdAt: stamp,
    },
  ]

  const clients: Client[] = CLIENT_SEED.map((client) => ({
    ...client,
    archived: false,
    createdAt: stamp,
    updatedAt: stamp,
  }))

  const products: Product[] = PRODUCT_SEED.map((product) => ({
    ...product,
    active: true,
    createdAt: stamp,
    updatedAt: stamp,
  }))

  const invoices: Invoice[] = []
  const sequences: Record<string, number> = {}

  for (let index = 0; index < 24; index += 1) {
    const monthsAgo = 5 - Math.floor(index / 4)
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, 3 + (index % 22)))
    const year = date.getUTCFullYear()
    const issueDate = date.toISOString().slice(0, 10)
    const client = clients[index % clients.length]!
    const itemCount = 1 + (index % 3)
    const items = Array.from({ length: itemCount }, (_, offset) => {
      const product = products[(index * 2 + offset) % products.length]!
      return {
        product,
        quantity: offset === 0 ? 1 : 1 + (index % 4),
      }
    })

    let status: InvoiceStatus
    if (monthsAgo >= 2) status = 'paid'
    else if (monthsAgo === 1) status = index % 5 === 0 ? 'draft' : 'issued'
    else status = index % 3 === 0 ? 'draft' : index % 3 === 1 ? 'issued' : 'paid'

    const totals = computeTotals(
      items.map((item) => ({
        description: item.product.name,
        quantity: item.quantity,
        unitPrice: item.product.unitPrice,
        taxRate: item.product.taxRate,
      })),
    )

    let number: string | null = null
    if (status !== 'draft') {
      const next = (sequences[String(year)] ?? 0) + 1
      sequences[String(year)] = next
      number = formatInvoiceNumber(year, next)
    }

    const id = `inv-${String(index + 1).padStart(3, '0')}`
    const stampAt = `${issueDate}T10:${String(index % 60).padStart(2, '0')}:00.000Z`

    invoices.push({
      id,
      number,
      clientId: client.id,
      clientName: client.name,
      status,
      issueDate,
      dueDate: null,
      currency: 'USD',
      notes: index % 4 === 0 ? 'Pago a 15 días. Gracias por su confianza.' : null,
      subtotal: totals.subtotal,
      taxTotal: totals.taxTotal,
      total: totals.total,
      itemCount: items.length,
      createdAt: stampAt,
      updatedAt: stampAt,
      issuedAt: status === 'draft' ? null : stampAt,
      paidAt: status === 'paid' ? stampAt : null,
      voidedAt: null,
      items: items.map((item, position) => {
        const line = computeLine({
          description: item.product.name,
          quantity: item.quantity,
          unitPrice: item.product.unitPrice,
          taxRate: item.product.taxRate,
        })
        return {
          id: `${id}-it-${position}`,
          productId: item.product.id,
          description: item.product.name,
          quantity: item.quantity,
          unitPrice: item.product.unitPrice,
          taxRate: item.product.taxRate,
          ...line,
          position,
        }
      }),
    })
  }

  return { users, clients, products, invoices, sequences }
}

function fail(message: string): never {
  throw new Error(message)
}

function publicUser(user: DemoUser): User {
  const { password: _password, ...rest } = user
  return rest
}

function requireClient(state: DemoState, id: string): Client {
  const client = state.clients.find((entry) => entry.id === id && !entry.archived)
  if (!client) fail('Cliente no encontrado.')
  return client
}

function invoiceView(state: DemoState, invoice: Invoice): Invoice {
  const client = state.clients.find((entry) => entry.id === invoice.clientId)
  return { ...invoice, clientName: client?.name ?? invoice.clientName, itemCount: invoice.items?.length ?? 0 }
}

function buildItems(input: InvoiceInput) {
  return input.items.map((item, position) => {
    const line = computeLine(item)
    return {
      id: uid('item'),
      productId: item.productId ?? null,
      description: item.description.trim(),
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      taxRate: item.taxRate,
      ...line,
      position,
    }
  })
}

function nextNumber(state: DemoState, year: number): string {
  const existing = state.invoices
    .filter((invoice) => invoice.number?.startsWith(`FAC-${year}-`))
    .map((invoice) => parseSequence(invoice.number))
  const next = Math.max(0, ...existing) + 1
  return formatInvoiceNumber(year, next)
}

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(value), 120)
  })
}

export const demoApi = {
  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const state = load()
    const user = state.users.find(
      (entry) => entry.email.toLowerCase() === email.trim().toLowerCase() && entry.password === password,
    )
    if (!user) fail('Correo o contraseña incorrectos.')
    localStorage.setItem(SESSION_KEY, user.id)
    return delay({ token: `demo-${user.id}`, user: publicUser(user) })
  },

  async register(input: { name: string; email: string; password: string }): Promise<{ token: string; user: User }> {
    const state = load()
    if (state.users.some((entry) => entry.email.toLowerCase() === input.email.trim().toLowerCase())) {
      fail('Ya existe una cuenta con ese correo.')
    }
    const user: DemoUser = {
      id: uid('usr'),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      password: input.password,
      role: 'admin',
      createdAt: nowISO(),
    }
    state.users.push(user)
    save(state)
    localStorage.setItem(SESSION_KEY, user.id)
    return delay({ token: `demo-${user.id}`, user: publicUser(user) })
  },

  async me(): Promise<User> {
    const state = load()
    const id = localStorage.getItem(SESSION_KEY)
    const user = state.users.find((entry) => entry.id === id)
    if (!user) fail('Sesión no encontrada.')
    return delay(publicUser(user))
  },

  async listClients(q?: string): Promise<Client[]> {
    const state = load()
    const term = q?.trim().toLowerCase()
    return delay(
      state.clients
        .filter((client) => !client.archived)
        .filter(
          (client) =>
            !term ||
            client.name.toLowerCase().includes(term) ||
            (client.email ?? '').toLowerCase().includes(term) ||
            (client.taxId ?? '').toLowerCase().includes(term),
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    )
  },

  async createClient(input: ClientInput): Promise<Client> {
    const state = load()
    if (state.clients.some((client) => !client.archived && client.name.toLowerCase() === input.name.trim().toLowerCase())) {
      fail('Ya existe un cliente con ese nombre.')
    }
    const stamp = nowISO()
    const client: Client = {
      id: uid('cli'),
      name: input.name.trim(),
      taxId: input.taxId?.trim() || null,
      email: input.email?.trim() || null,
      phone: input.phone?.trim() || null,
      address: input.address?.trim() || null,
      city: input.city?.trim() || null,
      notes: input.notes?.trim() || null,
      archived: false,
      createdAt: stamp,
      updatedAt: stamp,
    }
    state.clients.push(client)
    save(state)
    return delay(client)
  },

  async updateClient(id: string, input: Partial<ClientInput>): Promise<Client> {
    const state = load()
    const client = state.clients.find((entry) => entry.id === id)
    if (!client) fail('Cliente no encontrado.')
    Object.assign(client, {
      name: input.name?.trim() ?? client.name,
      taxId: input.taxId !== undefined ? input.taxId?.trim() || null : client.taxId,
      email: input.email !== undefined ? input.email?.trim() || null : client.email,
      phone: input.phone !== undefined ? input.phone?.trim() || null : client.phone,
      address: input.address !== undefined ? input.address?.trim() || null : client.address,
      city: input.city !== undefined ? input.city?.trim() || null : client.city,
      notes: input.notes !== undefined ? input.notes?.trim() || null : client.notes,
      updatedAt: nowISO(),
    })
    save(state)
    return delay(client)
  },

  async deleteClient(id: string): Promise<void> {
    const state = load()
    const used = state.invoices.filter((invoice) => invoice.clientId === id).length
    if (used > 0) fail(`No se puede archivar el cliente: tiene ${used} factura(s) asociada(s).`)
    const client = state.clients.find((entry) => entry.id === id)
    if (!client) fail('Cliente no encontrado.')
    client.archived = true
    save(state)
    return delay(undefined)
  },

  async listProducts(q?: string): Promise<Product[]> {
    const state = load()
    const term = q?.trim().toLowerCase()
    return delay(
      state.products
        .filter((product) => product.active)
        .filter(
          (product) =>
            !term ||
            product.name.toLowerCase().includes(term) ||
            product.sku.toLowerCase().includes(term),
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    )
  },

  async createProduct(input: ProductInput): Promise<Product> {
    const state = load()
    if (state.products.some((product) => product.sku.toUpperCase() === input.sku.trim().toUpperCase())) {
      fail('Ya existe un producto con ese SKU.')
    }
    const stamp = nowISO()
    const product: Product = {
      id: uid('prd'),
      sku: input.sku.trim().toUpperCase(),
      name: input.name.trim(),
      description: input.description?.trim() || null,
      unit: input.unit.trim() || 'unidad',
      unitPrice: input.unitPrice,
      taxRate: input.taxRate,
      active: true,
      createdAt: stamp,
      updatedAt: stamp,
    }
    state.products.push(product)
    save(state)
    return delay(product)
  },

  async updateProduct(id: string, input: Partial<ProductInput>): Promise<Product> {
    const state = load()
    const product = state.products.find((entry) => entry.id === id)
    if (!product) fail('Producto no encontrado.')
    Object.assign(product, {
      sku: input.sku?.trim().toUpperCase() ?? product.sku,
      name: input.name?.trim() ?? product.name,
      description: input.description !== undefined ? input.description?.trim() || null : product.description,
      unit: input.unit?.trim() ?? product.unit,
      unitPrice: input.unitPrice ?? product.unitPrice,
      taxRate: input.taxRate ?? product.taxRate,
      active: input.active ?? product.active,
      updatedAt: nowISO(),
    })
    save(state)
    return delay(product)
  },

  async deleteProduct(id: string): Promise<void> {
    const state = load()
    const product = state.products.find((entry) => entry.id === id)
    if (!product) fail('Producto no encontrado.')
    product.active = false
    product.updatedAt = nowISO()
    save(state)
    return delay(undefined)
  },

  async listInvoices(filters: { status?: string; q?: string } = {}): Promise<Invoice[]> {
    const state = load()
    const term = filters.q?.trim().toLowerCase()
    return delay(
      state.invoices
        .filter((invoice) => !filters.status || invoice.status === filters.status)
        .filter(
          (invoice) =>
            !term ||
            (invoice.number ?? '').toLowerCase().includes(term) ||
            (invoice.clientName ?? '').toLowerCase().includes(term),
        )
        .map((invoice) => ({ ...invoiceView(state, invoice), items: undefined }))
        .sort((a, b) => b.issueDate.localeCompare(a.issueDate) || b.createdAt.localeCompare(a.createdAt)),
    )
  },

  async getInvoice(id: string): Promise<Invoice> {
    const state = load()
    const invoice = state.invoices.find((entry) => entry.id === id)
    if (!invoice) fail('Factura no encontrada.')
    return delay(invoiceView(state, invoice))
  },

  async createInvoice(input: InvoiceInput): Promise<Invoice> {
    const state = load()
    requireClient(state, input.clientId)
    const id = uid('inv')
    const totals = computeTotals(input.items)
    const stamp = nowISO()
    const invoice: Invoice = {
      id,
      number: null,
      clientId: input.clientId,
      clientName: null,
      status: 'draft',
      issueDate: input.issueDate,
      dueDate: input.dueDate ?? null,
      currency: input.currency,
      notes: input.notes?.trim() || null,
      subtotal: totals.subtotal,
      taxTotal: totals.taxTotal,
      total: totals.total,
      itemCount: input.items.length,
      createdAt: stamp,
      updatedAt: stamp,
      issuedAt: null,
      paidAt: null,
      voidedAt: null,
      items: buildItems(input),
    }
    state.invoices.push(invoice)
    save(state)
    return delay(invoiceView(state, invoice))
  },

  async updateInvoice(id: string, input: InvoiceInput): Promise<Invoice> {
    const state = load()
    const invoice = state.invoices.find((entry) => entry.id === id)
    if (!invoice) fail('Factura no encontrada.')
    if (invoice.status !== 'draft') fail('Solo se pueden editar facturas en borrador.')
    requireClient(state, input.clientId)
    const totals = computeTotals(input.items)
    Object.assign(invoice, {
      clientId: input.clientId,
      issueDate: input.issueDate,
      dueDate: input.dueDate ?? null,
      currency: input.currency,
      notes: input.notes?.trim() || null,
      subtotal: totals.subtotal,
      taxTotal: totals.taxTotal,
      total: totals.total,
      itemCount: input.items.length,
      updatedAt: nowISO(),
      items: buildItems(input),
    })
    save(state)
    return delay(invoiceView(state, invoice))
  },

  async issueInvoice(id: string): Promise<Invoice> {
    const state = load()
    const invoice = state.invoices.find((entry) => entry.id === id)
    if (!invoice) fail('Factura no encontrada.')
    if (invoice.status !== 'draft') fail('Solo se pueden emitir borradores.')
    const year = Number(invoice.issueDate.slice(0, 4))
    invoice.number = nextNumber(state, year)
    invoice.status = 'issued'
    invoice.issuedAt = nowISO()
    invoice.updatedAt = invoice.issuedAt
    save(state)
    return delay(invoiceView(state, invoice))
  },

  async payInvoice(id: string): Promise<Invoice> {
    const state = load()
    const invoice = state.invoices.find((entry) => entry.id === id)
    if (!invoice) fail('Factura no encontrada.')
    if (invoice.status !== 'issued') fail('Solo se pueden pagar facturas emitidas.')
    invoice.status = 'paid'
    invoice.paidAt = nowISO()
    invoice.updatedAt = invoice.paidAt
    save(state)
    return delay(invoiceView(state, invoice))
  },

  async voidInvoice(id: string): Promise<Invoice> {
    const state = load()
    const invoice = state.invoices.find((entry) => entry.id === id)
    if (!invoice) fail('Factura no encontrada.')
    if (invoice.status !== 'issued' && invoice.status !== 'paid') fail('La factura no se puede anular.')
    invoice.status = 'void'
    invoice.voidedAt = nowISO()
    invoice.updatedAt = invoice.voidedAt
    save(state)
    return delay(invoiceView(state, invoice))
  },

  async deleteInvoice(id: string): Promise<void> {
    const state = load()
    const invoice = state.invoices.find((entry) => entry.id === id)
    if (!invoice) fail('Factura no encontrada.')
    if (invoice.status !== 'draft') fail('Solo se pueden eliminar borradores.')
    state.invoices = state.invoices.filter((entry) => entry.id !== id)
    save(state)
    return delay(undefined)
  },

  async dashboard(): Promise<DashboardSummary> {
    const state = load()
    const month = nowISO().slice(0, 7)
    const active = state.invoices.filter((invoice) => invoice.status === 'issued' || invoice.status === 'paid')
    const inMonth = (invoice: Invoice) => invoice.issueDate.slice(0, 7) === month

    const monthlyMap = new Map<string, { total: number; count: number }>()
    for (const invoice of active) {
      const key = invoice.issueDate.slice(0, 7)
      const entry = monthlyMap.get(key) ?? { total: 0, count: 0 }
      entry.total += invoice.total
      entry.count += 1
      monthlyMap.set(key, entry)
    }

    const topMap = new Map<string, { total: number; quantity: number }>()
    for (const invoice of active) {
      for (const item of invoice.items ?? []) {
        const entry = topMap.get(item.description) ?? { total: 0, quantity: 0 }
        entry.total += item.lineTotal
        entry.quantity += item.quantity
        topMap.set(item.description, entry)
      }
    }

    return delay({
      month,
      billedThisMonth: active.filter(inMonth).reduce((sum, invoice) => sum + invoice.total, 0),
      paidThisMonth: state.invoices
        .filter((invoice) => invoice.status === 'paid' && inMonth(invoice))
        .reduce((sum, invoice) => sum + invoice.total, 0),
      outstanding: state.invoices
        .filter((invoice) => invoice.status === 'issued')
        .reduce((sum, invoice) => sum + invoice.total, 0),
      outstandingCount: state.invoices.filter((invoice) => invoice.status === 'issued').length,
      drafts: state.invoices.filter((invoice) => invoice.status === 'draft').length,
      clients: state.clients.filter((client) => !client.archived).length,
      products: state.products.filter((product) => product.active).length,
      monthly: [...monthlyMap.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-6)
        .map(([key, value]) => ({ month: key, total: value.total, count: value.count })),
      topProducts: [...topMap.entries()]
        .map(([description, value]) => ({ description, ...value }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 5),
      recent: [...state.invoices]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 6)
        .map((invoice) => ({
          id: invoice.id,
          number: invoice.number,
          status: invoice.status,
          issueDate: invoice.issueDate,
          total: invoice.total,
          currency: invoice.currency,
          clientName: invoice.clientName ?? 'Cliente',
        })),
    })
  },
}

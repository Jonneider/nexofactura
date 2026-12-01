import { randomUUID } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { getDb } from './database.js'
import { hashPassword } from '../lib/password.js'
import { computeLine, computeTotals, formatInvoiceNumber } from '../domain/invoice.js'

interface SeedClient {
  id: string
  name: string
  taxId: string
  email: string
  phone: string
  address: string
  city: string
}

interface SeedProduct {
  id: string
  sku: string
  name: string
  description: string
  unit: string
  unitPrice: number
  taxRate: number
}

const CLIENTS: SeedClient[] = [
  {
    id: 'cli-aurora',
    name: 'Estudio Aurora C.A.',
    taxId: 'J-40112233-4',
    email: 'compras@estudioaurora.com',
    phone: '+58 212 555 1201',
    address: 'Torre Delta, piso 6, Chacao',
    city: 'Caracas',
  },
  {
    id: 'cli-merida',
    name: 'Grupo Mérida Servicios',
    taxId: 'J-30998877-1',
    email: 'admin@grupomerida.com',
    phone: '+58 274 555 3302',
    address: 'Av. Las Américas, edificio Centro',
    city: 'Mérida',
  },
  {
    id: 'cli-technorte',
    name: 'TechNorte S.A.',
    taxId: 'J-41223344-5',
    email: 'finanzas@technorte.io',
    phone: '+58 261 555 8810',
    address: 'Calle 77 con Av. 5, local 4',
    city: 'Maracaibo',
  },
  {
    id: 'cli-semilla',
    name: 'Fundación Semilla',
    taxId: 'J-29887766-0',
    email: 'proyectos@fundacionsemilla.org',
    phone: '+58 241 555 4477',
    address: 'Av. Bolívar Norte, galpón 12',
    city: 'Valencia',
  },
  {
    id: 'cli-sanrafael',
    name: 'Clínica San Rafael',
    taxId: 'J-40556677-8',
    email: 'gerencia@clinicasanrafael.com',
    phone: '+58 251 555 9020',
    address: 'Carrera 19, entre calles 8 y 9',
    city: 'Barquisimeto',
  },
  {
    id: 'cli-medina',
    name: 'Laura Medina',
    taxId: 'V-18765432',
    email: 'laura.medina@gmail.com',
    phone: '+58 414 555 7711',
    address: 'Res. Los Olivos, torre B, apto 3C',
    city: 'Guatire',
  },
]

const PRODUCTS: SeedProduct[] = [
  {
    id: 'prd-web',
    sku: 'DIS-WEB',
    name: 'Diseño de sitio web',
    description: 'Diseño y maquetación de sitio corporativo responsive.',
    unit: 'proyecto',
    unitPrice: 85_000,
    taxRate: 1600,
  },
  {
    id: 'prd-api',
    sku: 'DES-API',
    name: 'Desarrollo de API REST',
    description: 'Implementación de endpoints, validación y pruebas.',
    unit: 'hora',
    unitPrice: 3_500,
    taxRate: 1600,
  },
  {
    id: 'prd-soporte',
    sku: 'SOP-MEN',
    name: 'Soporte mensual',
    description: 'Mantenimiento correctivo y evolutivo del sistema.',
    unit: 'mes',
    unitPrice: 12_000,
    taxRate: 1600,
  },
  {
    id: 'prd-ux',
    sku: 'AUD-UX',
    name: 'Auditoría UX',
    description: 'Evaluación heurística y plan de mejoras priorizado.',
    unit: 'informe',
    unitPrice: 25_000,
    taxRate: 1600,
  },
  {
    id: 'prd-arq',
    sku: 'CON-ARQ',
    name: 'Consultoría de arquitectura',
    description: 'Revisión de arquitectura y definición de lineamientos.',
    unit: 'hora',
    unitPrice: 5_000,
    taxRate: 1600,
  },
  {
    id: 'prd-cap',
    sku: 'CAP-TAL',
    name: 'Capacitación técnica',
    description: 'Sesión de formación para el equipo del cliente.',
    unit: 'sesión',
    unitPrice: 8_000,
    taxRate: 1600,
  },
  {
    id: 'prd-saas',
    sku: 'LIC-SAAS',
    name: 'Licencia SaaS anual',
    description: 'Suscripción anual a la plataforma de gestión.',
    unit: 'año',
    unitPrice: 48_000,
    taxRate: 1600,
  },
  {
    id: 'prd-mant',
    sku: 'MANT-SRV',
    name: 'Mantenimiento de servidores',
    description: 'Monitoreo, actualizaciones y respaldos administrados.',
    unit: 'mes',
    unitPrice: 9_000,
    taxRate: 800,
  },
]

function isoDate(year: number, month: number, day: number): string {
  const date = new Date(Date.UTC(year, month, day))
  return date.toISOString().slice(0, 10)
}

export function seedDatabase(): { clients: number; products: number; invoices: number } {
  const db = getDb()
  const now = new Date()
  const createdAt = now.toISOString()

  db.exec(`
    DELETE FROM invoice_items;
    DELETE FROM invoices;
    DELETE FROM products;
    DELETE FROM clients;
    DELETE FROM users;
  `)

  db.prepare(
    'INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(
    'usr-admin',
    'Jonneider Almeida',
    'admin@nexofactura.app',
    hashPassword('demo1234'),
    'admin',
    createdAt,
  )

  const insertClient = db.prepare(
    `INSERT INTO clients (id, name, tax_id, email, phone, address, city, notes, archived, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL, 0, ?, ?)`,
  )
  for (const client of CLIENTS) {
    insertClient.run(
      client.id,
      client.name,
      client.taxId,
      client.email,
      client.phone,
      client.address,
      client.city,
      createdAt,
      createdAt,
    )
  }

  const insertProduct = db.prepare(
    `INSERT INTO products (id, sku, name, description, unit, unit_price, tax_rate, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
  )
  for (const product of PRODUCTS) {
    insertProduct.run(
      product.id,
      product.sku,
      product.name,
      product.description,
      product.unit,
      product.unitPrice,
      product.taxRate,
      createdAt,
      createdAt,
    )
  }

  const insertInvoice = db.prepare(
    `INSERT INTO invoices
      (id, number, client_id, status, issue_date, due_date, currency, notes,
       subtotal, tax_total, total, created_at, updated_at, issued_at, paid_at, voided_at)
     VALUES (?, ?, ?, ?, ?, ?, 'USD', ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
  )
  const insertItem = db.prepare(
    `INSERT INTO invoice_items
      (id, invoice_id, product_id, description, quantity, unit_price, tax_rate,
       line_subtotal, line_tax, line_total, position)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )

  const sequenceByYear = new Map<number, number>()
  let invoices = 0

  for (let index = 0; index < 24; index += 1) {
    const monthsAgo = 5 - Math.floor(index / 4)
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, 3 + (index % 22)))
    const year = date.getUTCFullYear()
    const issueDate = date.toISOString().slice(0, 10)
    const client = CLIENTS[index % CLIENTS.length]!
    const productCount = 1 + (index % 3)
    const items = Array.from({ length: productCount }, (_, offset) => {
      const product = PRODUCTS[(index * 2 + offset) % PRODUCTS.length]!
      return {
        product,
        quantity: offset === 0 ? 1 : 1 + (index % 4),
      }
    })

    let status: 'draft' | 'issued' | 'paid'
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
      const next = (sequenceByYear.get(year) ?? 0) + 1
      sequenceByYear.set(year, next)
      number = formatInvoiceNumber(year, next)
    }

    const invoiceId = `inv-${String(index + 1).padStart(3, '0')}`
    const stamp = `${issueDate}T10:${String(index % 60).padStart(2, '0')}:00.000Z`

    insertInvoice.run(
      invoiceId,
      number,
      client.id,
      status,
      issueDate,
      null,
      index % 4 === 0 ? 'Pago a 15 días. Gracias por su confianza.' : null,
      totals.subtotal,
      totals.taxTotal,
      totals.total,
      stamp,
      stamp,
      status === 'draft' ? null : stamp,
      status === 'paid' ? stamp : null,
    )

    items.forEach((item, position) => {
      const line = computeLine({
        description: item.product.name,
        quantity: item.quantity,
        unitPrice: item.product.unitPrice,
        taxRate: item.product.taxRate,
      })
      insertItem.run(
        randomUUID(),
        invoiceId,
        item.product.id,
        item.product.name,
        item.quantity,
        item.product.unitPrice,
        item.product.taxRate,
        line.lineSubtotal,
        line.lineTax,
        line.lineTotal,
        position,
      )
    })

    invoices += 1
  }

  return { clients: CLIENTS.length, products: PRODUCTS.length, invoices }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = seedDatabase()
  console.log(
    `Datos de demostración cargados: ${result.clients} clientes, ${result.products} productos, ${result.invoices} facturas.`,
  )
  console.log('Acceso: admin@nexofactura.app / demo1234')
}

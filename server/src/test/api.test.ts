import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { buildApp } from '../app.js'
import { openDatabase, setDatabase } from '../db/database.js'

let app: FastifyInstance
let token = ''

async function call(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  url: string,
  payload?: unknown,
) {
  const response = await app.inject({
    method,
    url,
    payload: payload as never,
    headers: token ? { authorization: `Bearer ${token}` } : {},
  })
  return { status: response.statusCode, body: response.json(), raw: response.rawPayload }
}

beforeAll(async () => {
  setDatabase(openDatabase(':memory:'))
  app = await buildApp()
  await app.ready()
})

afterAll(async () => {
  await app.close()
  setDatabase(null)
})

describe('API de NexoFactura', () => {
  it('expone un endpoint de salud', async () => {
    const response = await call('GET', '/api/health')
    expect(response.status).toBe(200)
    expect(response.body.status).toBe('ok')
  })

  it('protege las rutas privadas', async () => {
    const response = await call('GET', '/api/clients')
    expect(response.status).toBe(401)
  })

  it('registra un usuario y devuelve un token', async () => {
    const response = await call('POST', '/api/auth/register', {
      name: 'Jonneider Almeida',
      email: 'test@nexofactura.app',
      password: 'demo1234',
    })
    expect(response.status).toBe(201)
    expect(response.body.user.email).toBe('test@nexofactura.app')
    expect(typeof response.body.token).toBe('string')
    token = response.body.token
  })

  it('rechaza credenciales inválidas', async () => {
    const response = await call('POST', '/api/auth/login', {
      email: 'test@nexofactura.app',
      password: 'incorrecta',
    })
    expect(response.status).toBe(401)
  })

  it('valida los datos de entrada', async () => {
    const response = await call('POST', '/api/clients', { name: '' })
    expect(response.status).toBe(400)
    expect(response.body.details.length).toBeGreaterThan(0)
  })

  it('crea un cliente y un producto', async () => {
    const client = await call('POST', '/api/clients', {
      name: 'Cliente de Prueba',
      email: 'cliente@ejemplo.com',
      city: 'Caracas',
    })
    expect(client.status).toBe(201)
    expect(client.body.data.name).toBe('Cliente de Prueba')

    const product = await call('POST', '/api/products', {
      sku: 'TEST-001',
      name: 'Servicio de prueba',
      unitPrice: 10_000,
      taxRate: 1600,
    })
    expect(product.status).toBe(201)
    expect(product.body.data.unitPrice).toBe(10_000)
  })

  it('crea una factura en borrador y calcula los totales', async () => {
    const clients = await call('GET', '/api/clients')
    const products = await call('GET', '/api/products')
    const clientId = clients.body.data[0].id
    const product = products.body.data[0]

    const invoice = await call('POST', '/api/invoices', {
      clientId,
      issueDate: '2026-11-15',
      items: [
        { productId: product.id, description: product.name, quantity: 2, unitPrice: 10_000, taxRate: 1600 },
        { description: 'Descuento especial', quantity: 1, unitPrice: 5_000, taxRate: 0 },
      ],
    })

    expect(invoice.status).toBe(201)
    expect(invoice.body.data.status).toBe('draft')
    expect(invoice.body.data.subtotal).toBe(25_000)
    expect(invoice.body.data.taxTotal).toBe(3_200)
    expect(invoice.body.data.total).toBe(28_200)
    expect(invoice.body.data.items).toHaveLength(2)
  })

  it('emite, paga y bloquea la edición posterior', async () => {
    const list = await call('GET', '/api/invoices')
    const draft = list.body.data.find((invoice: { status: string }) => invoice.status === 'draft')

    const issued = await call('POST', `/api/invoices/${draft.id}/issue`)
    expect(issued.status).toBe(200)
    expect(issued.body.data.number).toMatch(/^FAC-\d{4}-0001$/)
    expect(issued.body.data.status).toBe('issued')

    const edit = await call('PATCH', `/api/invoices/${draft.id}`, {
      clientId: draft.clientId,
      issueDate: '2026-11-15',
      items: [{ description: 'Cambio', quantity: 1, unitPrice: 100, taxRate: 0 }],
    })
    expect(edit.status).toBe(409)

    const paid = await call('POST', `/api/invoices/${draft.id}/pay`)
    expect(paid.status).toBe(200)
    expect(paid.body.data.status).toBe('paid')
  })

  it('genera el PDF de la factura', async () => {
    const list = await call('GET', '/api/invoices')
    const invoice = list.body.data[0]
    const response = await app.inject({
      method: 'GET',
      url: `/api/invoices/${invoice.id}/pdf`,
      headers: { authorization: `Bearer ${token}` },
    })
    expect(response.statusCode).toBe(200)
    expect(response.headers['content-type']).toContain('application/pdf')
    expect(response.rawPayload.subarray(0, 4).toString()).toBe('%PDF')
  })

  it('resume los indicadores del panel', async () => {
    const response = await call('GET', '/api/dashboard/summary')
    expect(response.status).toBe(200)
    expect(response.body.data.clients).toBeGreaterThan(0)
    expect(Array.isArray(response.body.data.monthly)).toBe(true)
    expect(response.body.data.monthly.length).toBeLessThanOrEqual(6)
  })
})

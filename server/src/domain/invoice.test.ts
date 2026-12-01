import { describe, expect, it } from 'vitest'
import {
  canTransition,
  computeLine,
  computeTotals,
  formatInvoiceNumber,
  isEditable,
  parseSequence,
} from './invoice.js'

describe('computeLine', () => {
  it('calcula subtotal, impuesto y total en centavos', () => {
    const line = computeLine({ description: 'Servicio', quantity: 2, unitPrice: 50_000, taxRate: 1600 })
    expect(line).toEqual({ lineSubtotal: 100_000, lineTax: 16_000, lineTotal: 116_000 })
  })

  it('redondea cantidades decimales al centavo', () => {
    const line = computeLine({ description: 'Horas', quantity: 1.5, unitPrice: 3_333, taxRate: 0 })
    expect(line.lineSubtotal).toBe(5_000)
    expect(line.lineTax).toBe(0)
  })

  it('admite tasa cero (exento)', () => {
    const line = computeLine({ description: 'Exento', quantity: 1, unitPrice: 10_000, taxRate: 0 })
    expect(line.lineTotal).toBe(10_000)
  })
})

describe('computeTotals', () => {
  it('suma varias líneas con tasas distintas', () => {
    const totals = computeTotals([
      { description: 'A', quantity: 1, unitPrice: 10_000, taxRate: 1600 },
      { description: 'B', quantity: 2, unitPrice: 5_000, taxRate: 800 },
    ])
    expect(totals).toEqual({ subtotal: 20_000, taxTotal: 2_400, total: 22_400 })
  })

  it('devuelve ceros sin líneas', () => {
    expect(computeTotals([])).toEqual({ subtotal: 0, taxTotal: 0, total: 0 })
  })
})

describe('numeración', () => {
  it('formatea con cuatro dígitos', () => {
    expect(formatInvoiceNumber(2026, 7)).toBe('FAC-2026-0007')
    expect(formatInvoiceNumber(2026, 1234)).toBe('FAC-2026-1234')
  })

  it('extrae la secuencia de un número existente', () => {
    expect(parseSequence('FAC-2026-0042')).toBe(42)
    expect(parseSequence(null)).toBe(0)
    expect(parseSequence('sin-numero')).toBe(0)
  })
})

describe('ciclo de vida', () => {
  it('permite emitir un borrador', () => {
    expect(canTransition('draft', 'issued')).toBe(true)
  })

  it('no permite pagar un borrador', () => {
    expect(canTransition('draft', 'paid')).toBe(false)
  })

  it('no permite reabrir una factura anulada', () => {
    expect(canTransition('void', 'issued')).toBe(false)
  })

  it('solo los borradores son editables', () => {
    expect(isEditable('draft')).toBe(true)
    expect(isEditable('issued')).toBe(false)
  })
})

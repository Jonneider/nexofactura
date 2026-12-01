import { describe, expect, it } from 'vitest'
import {
  computeLine,
  computeTotals,
  formatInvoiceNumber,
  formatMoney,
  parseMoneyInput,
  parseSequence,
} from './money'

describe('cálculo de facturas', () => {
  it('calcula una línea con impuesto de 16 %', () => {
    const line = computeLine({ description: 'Servicio', quantity: 2, unitPrice: 10_000, taxRate: 1600 })
    expect(line.lineSubtotal).toBe(20_000)
    expect(line.lineTax).toBe(3_200)
    expect(line.lineTotal).toBe(23_200)
  })

  it('respeta las líneas exentas', () => {
    const line = computeLine({ description: 'Descuento', quantity: 1, unitPrice: 5_000, taxRate: 0 })
    expect(line.lineTax).toBe(0)
    expect(line.lineTotal).toBe(5_000)
  })

  it('suma los totales de varias líneas', () => {
    const totals = computeTotals([
      { description: 'A', quantity: 1, unitPrice: 100_000, taxRate: 1600 },
      { description: 'B', quantity: 3, unitPrice: 2_500, taxRate: 800 },
    ])
    expect(totals.subtotal).toBe(107_500)
    expect(totals.taxTotal).toBe(16_600)
    expect(totals.total).toBe(124_100)
  })
})

describe('numeración', () => {
  it('genera números consecutivos con relleno', () => {
    expect(formatInvoiceNumber(2026, 1)).toBe('FAC-2026-0001')
    expect(formatInvoiceNumber(2026, 42)).toBe('FAC-2026-0042')
  })

  it('extrae la secuencia de un número existente', () => {
    expect(parseSequence('FAC-2026-0007')).toBe(7)
    expect(parseSequence(null)).toBe(0)
  })
})

describe('formato de dinero', () => {
  it('interpreta coma y punto decimal', () => {
    expect(parseMoneyInput('1250,50')).toBe(125_050)
    expect(parseMoneyInput('1.250,50')).toBe(125_050)
    expect(parseMoneyInput('1250.50')).toBe(125_050)
    expect(parseMoneyInput('1,250.50')).toBe(125_050)
  })

  it('formatea centavos con dos decimales', () => {
    expect(formatMoney(123_456, 'USD')).toContain('1.234,56')
  })
})

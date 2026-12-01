import type { InvoiceItemInput, InvoiceStatus } from './types'

export const TAX_BASIS = 10_000

export function computeLine(line: InvoiceItemInput) {
  const lineSubtotal = Math.round(line.quantity * line.unitPrice)
  const lineTax = Math.round((lineSubtotal * line.taxRate) / TAX_BASIS)
  return { lineSubtotal, lineTax, lineTotal: lineSubtotal + lineTax }
}

export function computeTotals(lines: InvoiceItemInput[]) {
  return lines.reduce(
    (acc, line) => {
      const totals = computeLine(line)
      return {
        subtotal: acc.subtotal + totals.lineSubtotal,
        taxTotal: acc.taxTotal + totals.lineTax,
        total: acc.total + totals.lineTotal,
      }
    },
    { subtotal: 0, taxTotal: 0, total: 0 },
  )
}

export function formatInvoiceNumber(year: number, sequence: number): string {
  return `FAC-${year}-${String(sequence).padStart(4, '0')}`
}

export function parseSequence(number: string | null | undefined): number {
  if (!number) return 0
  const match = /-(\d+)$/.exec(number)
  return match ? Number(match[1]) : 0
}

export function formatMoney(cents: number, currency = 'USD'): string {
  const value = (cents / 100).toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `${currency} ${value}`
}

export function formatMoneyCompact(cents: number, currency = 'USD'): string {
  const value = cents / 100
  if (Math.abs(value) >= 1000) {
    return `${currency} ${(value / 1000).toFixed(1)}k`
  }
  return `${currency} ${value.toFixed(0)}`
}

/** Convierte "1.234,56" o "1234.56" a centavos. */
export function parseMoneyInput(input: string): number {
  const clean = input.replace(/[^\d.,-]/g, '')
  const lastComma = clean.lastIndexOf(',')
  const lastDot = clean.lastIndexOf('.')
  let normalized = clean
  if (lastComma > lastDot) {
    normalized = clean.replace(/\./g, '').replace(',', '.')
  } else {
    normalized = clean.replace(/,/g, '')
  }
  const value = Number(normalized)
  return Number.isFinite(value) ? Math.round(value * 100) : 0
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2)
}

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Borrador',
  issued: 'Emitida',
  paid: 'Pagada',
  void: 'Anulada',
}

export const statusTones: Record<InvoiceStatus, string> = {
  draft: 'badge-muted',
  issued: 'badge-info',
  paid: 'badge-ok',
  void: 'badge-danger',
}

export const taxOptions = [
  { value: 1600, label: '16 %' },
  { value: 800, label: '8 %' },
  { value: 0, label: 'Exento' },
]

export const TAX_BASIS = 10_000

export interface LineInput {
  description: string
  quantity: number
  unitPrice: number
  taxRate: number
}

export interface LineTotals {
  lineSubtotal: number
  lineTax: number
  lineTotal: number
}

export interface InvoiceTotals {
  subtotal: number
  taxTotal: number
  total: number
}

/**
 * Calcula una línea en centavos.
 * `taxRate` está en puntos base: 1600 = 16 %.
 */
export function computeLine(line: LineInput): LineTotals {
  const lineSubtotal = Math.round(line.quantity * line.unitPrice)
  const lineTax = Math.round((lineSubtotal * line.taxRate) / TAX_BASIS)
  return { lineSubtotal, lineTax, lineTotal: lineSubtotal + lineTax }
}

export function computeTotals(lines: LineInput[]): InvoiceTotals {
  return lines.reduce<InvoiceTotals>(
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

/** FAC-2026-0007 */
export function formatInvoiceNumber(year: number, sequence: number): string {
  return `FAC-${year}-${String(sequence).padStart(4, '0')}`
}

export function parseSequence(number: string | null | undefined): number {
  if (!number) return 0
  const match = /-(\d+)$/.exec(number)
  return match ? Number(match[1]) : 0
}

export type InvoiceStatus = 'draft' | 'issued' | 'paid' | 'void'

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Borrador',
  issued: 'Emitida',
  paid: 'Pagada',
  void: 'Anulada',
}

/** Transiciones permitidas del ciclo de vida de una factura. */
export const transitions: Record<InvoiceStatus, InvoiceStatus[]> = {
  draft: ['issued'],
  issued: ['paid', 'void'],
  paid: ['void'],
  void: [],
}

export function canTransition(from: InvoiceStatus, to: InvoiceStatus): boolean {
  return transitions[from].includes(to)
}

export function isEditable(status: InvoiceStatus): boolean {
  return status === 'draft'
}

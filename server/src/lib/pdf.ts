import PDFDocument from 'pdfkit'

export interface PdfLine {
  description: string
  quantity: number
  unitPrice: number
  taxRate: number
  lineSubtotal: number
  lineTax: number
  lineTotal: number
}

export interface PdfInvoice {
  number: string | null
  status: string
  issueDate: string
  dueDate: string | null
  currency: string
  notes: string | null
  subtotal: number
  taxTotal: number
  total: number
  client: { name: string; taxId: string | null; email: string | null; address: string | null; city: string | null }
  items: PdfLine[]
}

const INK = '#0f172a'
const MUTED = '#64748b'
const BRAND = '#0d9488'
const LINE = '#e2e8f0'

function money(cents: number, currency: string): string {
  const value = (cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `${currency} ${value}`
}

function shortDate(iso: string | null): string {
  if (!iso) return '—'
  const [year, month, day] = iso.slice(0, 10).split('-')
  return `${day}/${month}/${year}`
}

function statusLabel(status: string): string {
  return { draft: 'Borrador', issued: 'Emitida', paid: 'Pagada', void: 'Anulada' }[status] ?? status
}

export function buildInvoicePdf(invoice: PdfInvoice): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48, info: { Title: invoice.number ?? 'Factura' } })
    const chunks: Buffer[] = []
    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    const left = 48
    const right = 547
    const contentWidth = right - left

    // Encabezado
    doc.fillColor(BRAND).font('Helvetica-Bold').fontSize(20).text('NEXOFACTURA', left, 48)
    doc.fillColor(MUTED).font('Helvetica').fontSize(9).text('Gestión de facturación', left, 74)

    doc.fillColor(INK).font('Helvetica-Bold').fontSize(14).text(invoice.number ?? 'BORRADOR', left, 48, {
      width: contentWidth,
      align: 'right',
    })
    doc
      .fillColor(MUTED)
      .font('Helvetica')
      .fontSize(9)
      .text(`${statusLabel(invoice.status)} · ${shortDate(invoice.issueDate)}`, left, 68, {
        width: contentWidth,
        align: 'right',
      })

    doc.moveTo(left, 96).lineTo(right, 96).strokeColor(LINE).lineWidth(1).stroke()

    // Emisor y cliente
    const blockTop = 112
    doc.fillColor(MUTED).font('Helvetica-Bold').fontSize(8).text('EMISOR', left, blockTop)
    doc.fillColor(INK).font('Helvetica-Bold').fontSize(10).text('NexoFactura C.A.', left, blockTop + 14)
    doc
      .fillColor(MUTED)
      .font('Helvetica')
      .fontSize(9)
      .text('RIF J-40123456-7', left, blockTop + 28)
      .text('Av. Principal, Caracas, Venezuela', left, blockTop + 40)
      .text('hola@nexofactura.app', left, blockTop + 52)

    const clientX = 300
    doc.fillColor(MUTED).font('Helvetica-Bold').fontSize(8).text('CLIENTE', clientX, blockTop)
    doc.fillColor(INK).font('Helvetica-Bold').fontSize(10).text(invoice.client.name, clientX, blockTop + 14, {
      width: 247,
    })
    doc.fillColor(MUTED).font('Helvetica').fontSize(9)
    let clientY = blockTop + 28
    if (invoice.client.taxId) {
      doc.text(`RIF / CI: ${invoice.client.taxId}`, clientX, clientY)
      clientY += 12
    }
    if (invoice.client.address) {
      doc.text(invoice.client.address, clientX, clientY, { width: 247 })
      clientY += 12
    }
    if (invoice.client.city) {
      doc.text(invoice.client.city, clientX, clientY)
      clientY += 12
    }
    if (invoice.client.email) {
      doc.text(invoice.client.email, clientX, clientY)
      clientY += 12
    }

    // Tabla
    let y = Math.max(blockTop + 80, clientY + 12)
    doc.rect(left, y, contentWidth, 22).fill('#f1f5f9')
    doc.fillColor(MUTED).font('Helvetica-Bold').fontSize(8)
    doc.text('DESCRIPCIÓN', left + 8, y + 7, { width: 230 })
    doc.text('CANT.', left + 244, y + 7, { width: 44, align: 'right' })
    doc.text('PRECIO', left + 292, y + 7, { width: 74, align: 'right' })
    doc.text('IMPUESTO', left + 370, y + 7, { width: 60, align: 'right' })
    doc.text('TOTAL', left + 436, y + 7, { width: 111, align: 'right' })
    y += 30

    doc.font('Helvetica').fontSize(9).fillColor(INK)
    for (const item of invoice.items) {
      if (y > 700) {
        doc.addPage()
        y = 60
      }
      const descriptionHeight = doc.heightOfString(item.description, { width: 226 })
      doc.fillColor(INK).text(item.description, left + 8, y, { width: 226 })
      doc.fillColor(MUTED).text(String(item.quantity), left + 244, y, { width: 44, align: 'right' })
      doc.text(money(item.unitPrice, invoice.currency), left + 292, y, { width: 74, align: 'right' })
      doc.text(`${(item.taxRate / 100).toFixed(0)} %`, left + 370, y, { width: 60, align: 'right' })
      doc.fillColor(INK).text(money(item.lineTotal, invoice.currency), left + 436, y, {
        width: 111,
        align: 'right',
      })
      y += Math.max(descriptionHeight, 12) + 10
      doc.moveTo(left, y - 5).lineTo(right, y - 5).strokeColor('#f1f5f9').lineWidth(1).stroke()
    }

    // Totales
    y += 6
    const totalsX = 330
    const valueX = 436
    const rows: Array<[string, string, boolean]> = [
      ['Subtotal', money(invoice.subtotal, invoice.currency), false],
      ['Impuestos', money(invoice.taxTotal, invoice.currency), false],
      ['Total', money(invoice.total, invoice.currency), true],
    ]
    for (const [label, value, strong] of rows) {
      if (strong) {
        doc.rect(totalsX, y - 4, right - totalsX, 24).fill('#0f172a')
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(10)
      } else {
        doc.fillColor(MUTED).font('Helvetica').fontSize(9)
      }
      doc.text(label, totalsX + 8, y + 2, { width: 90 })
      doc.text(value, valueX, y + 2, { width: 103, align: 'right' })
      y += strong ? 30 : 16
    }

    // Notas y pie
    if (invoice.notes) {
      doc.fillColor(MUTED).font('Helvetica-Bold').fontSize(8).text('NOTAS', left, y + 6)
      doc.fillColor(INK).font('Helvetica').fontSize(9).text(invoice.notes, left, y + 18, {
        width: 260,
      })
    }

    doc
      .fillColor(MUTED)
      .font('Helvetica')
      .fontSize(7.5)
      .text(
        `Documento generado por NexoFactura · ${shortDate(new Date().toISOString())}`,
        left,
        780,
        { width: contentWidth, align: 'center' },
      )

    doc.end()
  })
}

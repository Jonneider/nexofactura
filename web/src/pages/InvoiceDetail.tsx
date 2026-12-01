import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock3,
  FileDown,
  Pencil,
  Send,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { api, ApiError } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { Card, ConfirmDialog, PageHeader, Spinner } from '@/components/ui'
import StatusBadge from '@/components/StatusBadge'
import { toast } from '@/store/toast'

export default function InvoiceDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [confirm, setConfirm] = useState<'issue' | 'void' | 'delete' | null>(null)

  const { data: invoice, isLoading } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => api.getInvoice(id as string),
    enabled: Boolean(id),
  })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['invoice', id] })
    queryClient.invalidateQueries({ queryKey: ['invoices'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const onError = (error: unknown) =>
    toast(error instanceof ApiError ? error.message : 'La operación no se pudo completar.', 'error')

  const issue = useMutation({
    mutationFn: () => api.issueInvoice(id as string),
    onSuccess: () => {
      refresh()
      toast('Factura emitida con numeración secuencial.')
      setConfirm(null)
    },
    onError,
  })

  const pay = useMutation({
    mutationFn: () => api.payInvoice(id as string),
    onSuccess: () => {
      refresh()
      toast('Factura marcada como pagada.')
    },
    onError,
  })

  const voidInvoice = useMutation({
    mutationFn: () => api.voidInvoice(id as string),
    onSuccess: () => {
      refresh()
      toast('Factura anulada. El registro se conserva.', 'info')
      setConfirm(null)
    },
    onError,
  })

  const remove = useMutation({
    mutationFn: () => api.deleteInvoice(id as string),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast('Borrador eliminado.', 'info')
      navigate('/facturas')
    },
    onError,
  })

  const download = async () => {
    if (!invoice) return
    try {
      const downloaded = await api.downloadPdf(invoice.id, `${invoice.number ?? 'borrador'}.pdf`)
      if (downloaded) toast('PDF descargado.')
    } catch (error) {
      onError(error)
    }
  }

  if (isLoading || !invoice) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner />
      </div>
    )
  }

  const timeline = [
    { label: 'Creada', at: invoice.createdAt, icon: Clock3 },
    invoice.issuedAt ? { label: 'Emitida', at: invoice.issuedAt, icon: Send } : null,
    invoice.paidAt ? { label: 'Pagada', at: invoice.paidAt, icon: CheckCircle2 } : null,
    invoice.voidedAt ? { label: 'Anulada', at: invoice.voidedAt, icon: Ban } : null,
  ].filter(Boolean) as Array<{ label: string; at: string; icon: typeof Clock3 }>

  return (
    <div className="fade-in">
      <div className="no-print">
        <PageHeader
          title={invoice.number ?? 'Borrador de factura'}
          subtitle={`Emitida el ${formatDate(invoice.issueDate)} · ${invoice.clientName ?? 'Cliente'}`}
          actions={
            <>
              <Link to="/facturas" className="btn btn-outline">
                <ArrowLeft className="size-4" />
                Volver
              </Link>
              {invoice.status === 'draft' ? (
                <>
                  <Link to={`/facturas/${invoice.id}/editar`} className="btn btn-outline">
                    <Pencil className="size-4" />
                    Editar
                  </Link>
                  <button type="button" className="btn btn-primary" onClick={() => setConfirm('issue')}>
                    <Send className="size-4" />
                    Emitir
                  </button>
                </>
              ) : null}
              {invoice.status === 'issued' ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => pay.mutate()}
                  disabled={pay.isPending}
                >
                  <CheckCircle2 className="size-4" />
                  Marcar pagada
                </button>
              ) : null}
              {invoice.status === 'issued' || invoice.status === 'paid' ? (
                <button
                  type="button"
                  className="btn btn-outline hover:!text-danger"
                  onClick={() => setConfirm('void')}
                >
                  <Ban className="size-4" />
                  Anular
                </button>
              ) : null}
              <button type="button" className="btn btn-outline" onClick={download}>
                <FileDown className="size-4" />
                {api.isDemo ? 'Imprimir / PDF' : 'Descargar PDF'}
              </button>
              {invoice.status === 'draft' ? (
                <button
                  type="button"
                  className="btn btn-ghost hover:!text-danger"
                  onClick={() => setConfirm('delete')}
                  aria-label="Eliminar borrador"
                >
                  <Trash2 className="size-4" />
                </button>
              ) : null}
            </>
          }
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="min-w-0 p-6 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">NexoFactura C.A.</p>
              <p className="mt-1 text-xs text-muted">RIF J-40123456-7 · Caracas, Venezuela</p>
              <p className="text-xs text-muted">hola@nexofactura.app</p>
            </div>
            <div className="text-right">
              <p className="mono text-lg font-bold text-ink">{invoice.number ?? 'BORRADOR'}</p>
              <div className="mt-1 flex justify-end">
                <StatusBadge status={invoice.status} />
              </div>
            </div>
          </div>

          <div className="grid gap-6 py-5 sm:grid-cols-2">
            <div>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-muted">Cliente</p>
              <p className="mt-1 font-semibold text-ink">{invoice.clientName ?? '—'}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-muted">Fechas</p>
              <p className="mt-1 text-sm text-slate-700">Emisión: {formatDate(invoice.issueDate)}</p>
              {invoice.dueDate ? (
                <p className="text-sm text-slate-700">Vence: {formatDate(invoice.dueDate)}</p>
              ) : null}
            </div>
          </div>

          <div className="table-wrap -mx-6">
            <table>
              <thead>
                <tr>
                  <th>Descripción</th>
                  <th className="text-right">Cant.</th>
                  <th className="text-right">Precio</th>
                  <th className="text-right">Imp.</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {(invoice.items ?? []).map((item) => (
                  <tr key={item.id}>
                    <td className="text-slate-700">{item.description}</td>
                    <td className="text-right text-slate-600">{item.quantity}</td>
                    <td className="mono whitespace-nowrap text-right text-slate-600">
                      {formatMoney(item.unitPrice, invoice.currency)}
                    </td>
                    <td className="text-right text-slate-600">{(item.taxRate / 100).toFixed(0)} %</td>
                    <td className="mono whitespace-nowrap text-right font-semibold text-ink">
                      {formatMoney(item.lineTotal, invoice.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex justify-end">
            <dl className="w-full max-w-xs space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="mono text-ink">{formatMoney(invoice.subtotal, invoice.currency)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Impuestos</dt>
                <dd className="mono text-ink">{formatMoney(invoice.taxTotal, invoice.currency)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2">
                <dt className="font-semibold text-ink">Total</dt>
                <dd className="mono text-lg font-bold text-brand">
                  {formatMoney(invoice.total, invoice.currency)}
                </dd>
              </div>
            </dl>
          </div>

          {invoice.notes ? (
            <div className="mt-5 rounded-lg bg-surface px-4 py-3">
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-muted">Notas</p>
              <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{invoice.notes}</p>
            </div>
          ) : null}
        </Card>

        <div className="min-w-0 space-y-4 no-print">
          <Card className="p-5">
            <h2 className="font-semibold text-ink">Trazabilidad</h2>
            <ol className="mt-4 space-y-3">
              {timeline.map((entry) => {
                const Icon = entry.icon
                return (
                  <li key={entry.label} className="flex items-start gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-teal-50 text-brand">
                      <Icon className="size-3.5" />
                    </span>
                    <div>
                      <p className="text-sm font-medium text-ink">{entry.label}</p>
                      <p className="text-xs text-muted">{formatDate(entry.at)}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </Card>

          <Card className="p-5">
            <h2 className="font-semibold text-ink">Resumen</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Líneas</dt>
                <dd className="font-medium text-ink">{invoice.itemCount}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Moneda</dt>
                <dd className="font-medium text-ink">{invoice.currency}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Estado</dt>
                <dd>
                  <StatusBadge status={invoice.status} />
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirm === 'issue'}
        title="Emitir factura"
        message="Al emitir se asigna un número secuencial y la factura deja de ser editable. ¿Deseas continuar?"
        confirmLabel="Emitir factura"
        tone="primary"
        onConfirm={() => issue.mutate()}
        onClose={() => setConfirm(null)}
      />

      <ConfirmDialog
        open={confirm === 'void'}
        title="Anular factura"
        message="La factura quedará anulada de forma permanente. El registro y su número se conservan para efectos fiscales."
        confirmLabel="Anular factura"
        onConfirm={() => voidInvoice.mutate()}
        onClose={() => setConfirm(null)}
      />

      <ConfirmDialog
        open={confirm === 'delete'}
        title="Eliminar borrador"
        message="El borrador se eliminará definitivamente. Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        onConfirm={() => remove.mutate()}
        onClose={() => setConfirm(null)}
      />
    </div>
  )
}

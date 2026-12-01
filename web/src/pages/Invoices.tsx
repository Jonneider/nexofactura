import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { FileText, Plus, Search } from 'lucide-react'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { formatMoney, statusLabels } from '@/lib/money'
import { Card, EmptyState, PageHeader, Spinner } from '@/components/ui'
import StatusBadge from '@/components/StatusBadge'
import { cn } from '@/lib/cn'
import type { InvoiceStatus } from '@/lib/types'

const tabs: Array<{ value: string; label: string }> = [
  { value: '', label: 'Todas' },
  { value: 'draft', label: 'Borradores' },
  { value: 'issued', label: 'Emitidas' },
  { value: 'paid', label: 'Pagadas' },
  { value: 'void', label: 'Anuladas' },
]

export default function Invoices() {
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')

  const { data: invoices, isLoading } = useQuery({
    queryKey: ['invoices', status],
    queryFn: () => api.listInvoices({ status: status || undefined }),
  })

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return (invoices ?? []).filter(
      (invoice) =>
        !term ||
        (invoice.number ?? '').toLowerCase().includes(term) ||
        (invoice.clientName ?? '').toLowerCase().includes(term),
    )
  }, [invoices, query])

  const totals = useMemo(
    () => ({
      count: filtered.length,
      amount: filtered
        .filter((invoice) => invoice.status === 'issued' || invoice.status === 'paid')
        .reduce((sum, invoice) => sum + invoice.total, 0),
    }),
    [filtered],
  )

  return (
    <div className="fade-in">
      <PageHeader
        title="Facturas"
        subtitle="Ciclo de vida completo: borrador, emitida, pagada y anulada."
        actions={
          <Link to="/facturas/nueva" className="btn btn-primary">
            <Plus className="size-4" />
            Nueva factura
          </Link>
        }
      />

      <Card className="mb-4 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatus(tab.value)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                  status === tab.value
                    ? 'bg-ink text-white shadow-sm'
                    : 'bg-surface text-slate-600 hover:bg-slate-200/70',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar número o cliente…"
              aria-label="Buscar facturas"
            />
          </div>
        </div>
      </Card>

      <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-muted">
        <span>
          <strong className="text-ink">{totals.count}</strong> factura(s)
        </span>
        <span className="text-slate-300">·</span>
        <span>
          Monto facturado: <strong className="text-ink">{formatMoney(totals.amount)}</strong>
        </span>
      </div>

      <Card>
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Sin facturas"
            description={
              status
                ? `No hay facturas en estado "${statusLabels[status as InvoiceStatus]}".`
                : 'Crea tu primera factura para empezar a facturar.'
            }
            action={
              <Link to="/facturas/nueva" className="btn btn-primary">
                <Plus className="size-4" />
                Nueva factura
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Número</th>
                  <th>Cliente</th>
                  <th>Emisión</th>
                  <th>Líneas</th>
                  <th>Estado</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((invoice) => (
                  <tr key={invoice.id}>
                    <td>
                      <Link
                        to={`/facturas/${invoice.id}`}
                        className="mono font-semibold text-brand hover:underline"
                      >
                        {invoice.number ?? 'Borrador'}
                      </Link>
                    </td>
                    <td className="max-w-[16rem] truncate text-slate-700">{invoice.clientName ?? '—'}</td>
                    <td className="whitespace-nowrap text-[0.82rem] text-muted">
                      {formatDate(invoice.issueDate)}
                    </td>
                    <td className="text-[0.82rem] text-muted">{invoice.itemCount}</td>
                    <td>
                      <StatusBadge status={invoice.status} />
                    </td>
                    <td className="mono whitespace-nowrap text-right font-semibold text-ink">
                      {formatMoney(invoice.total, invoice.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

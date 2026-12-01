import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowUpRight,
  CircleDollarSign,
  Clock3,
  FileText,
  Plus,
  TrendingUp,
  Users,
} from 'lucide-react'
import { api } from '@/lib/api'
import { formatMonth } from '@/lib/format'
import { formatMoney, formatMoneyCompact } from '@/lib/money'
import { Card, PageHeader, Spinner } from '@/components/ui'
import StatusBadge from '@/components/StatusBadge'
import type { InvoiceStatus } from '@/lib/types'

function Kpi({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string
  value: string
  hint: string
  icon: typeof FileText
  tone: string
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-muted">{label}</p>
          <p className="kpi-value mt-1.5">{value}</p>
          <p className="mt-1 text-xs text-muted">{hint}</p>
        </div>
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}>
          <Icon className="size-5" />
        </span>
      </div>
    </Card>
  )
}

export default function Dashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: () => api.dashboard() })

  if (isLoading || !data) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner />
      </div>
    )
  }

  const maxTop = Math.max(1, ...data.topProducts.map((item) => item.total))

  return (
    <div className="fade-in">
      <PageHeader
        title="Panel de control"
        subtitle="Resumen de facturación, cartera por cobrar y actividad reciente."
        actions={
          <>
            <Link to="/clientes" className="btn btn-outline">
              <Users className="size-4" />
              Clientes
            </Link>
            <Link to="/facturas/nueva" className="btn btn-primary">
              <Plus className="size-4" />
              Nueva factura
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Facturado este mes"
          value={formatMoney(data.billedThisMonth)}
          hint={`${data.monthly.at(-1)?.count ?? 0} facturas emitidas`}
          icon={TrendingUp}
          tone="bg-teal-50 text-brand"
        />
        <Kpi
          label="Cobrado este mes"
          value={formatMoney(data.paidThisMonth)}
          hint="Facturas marcadas como pagadas"
          icon={CircleDollarSign}
          tone="bg-emerald-50 text-ok"
        />
        <Kpi
          label="Por cobrar"
          value={formatMoney(data.outstanding)}
          hint={`${data.outstandingCount} factura(s) emitida(s)`}
          icon={Clock3}
          tone="bg-amber-50 text-warn"
        />
        <Kpi
          label="Borradores"
          value={String(data.drafts)}
          hint="Pendientes de emitir"
          icon={FileText}
          tone="bg-slate-100 text-slate-600"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2 min-w-0">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-ink">Facturación por mes</h2>
              <p className="text-xs text-muted">Últimos 6 meses · facturas emitidas y pagadas</p>
            </div>
            <span className="badge badge-brand">
              {formatMoney(data.monthly.reduce((sum, point) => sum + point.total, 0))}
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="month"
                  tickFormatter={formatMonth}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <YAxis
                  tickFormatter={(value: number) => formatMoneyCompact(value).replace('USD ', '')}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  width={64}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(13,148,136,0.06)' }}
                  formatter={(value) => [formatMoney(Number(value)), 'Facturado']}
                  labelFormatter={(label) => formatMonth(String(label))}
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid #e2e8f0',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="total" fill="#0d9488" radius={[6, 6, 0, 0]} maxBarSize={54} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 min-w-0">
          <h2 className="font-semibold text-ink">Productos más facturados</h2>
          <p className="text-xs text-muted">Por monto facturado</p>
          <div className="mt-4 space-y-3">
            {data.topProducts.length === 0 ? (
              <p className="text-sm text-muted">Aún no hay facturas emitidas.</p>
            ) : (
              data.topProducts.map((item) => (
                <div key={item.description}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-medium text-slate-700">{item.description}</span>
                    <span className="mono shrink-0 text-xs text-muted">{formatMoney(item.total)}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-500"
                      style={{ width: `${Math.max(6, (item.total / maxTop) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4">
            <div>
              <p className="text-xs text-muted">Clientes</p>
              <p className="text-lg font-bold text-ink">{data.clients}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Productos activos</p>
              <p className="text-lg font-bold text-ink">{data.products}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="font-semibold text-ink">Actividad reciente</h2>
            <p className="text-xs text-muted">Últimas facturas registradas</p>
          </div>
          <Link
            to="/facturas"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
          >
            Ver todas <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
        <div className="table-wrap hidden sm:block">
          <table>
            <thead>
              <tr>
                <th>Número</th>
                <th>Cliente</th>
                <th>Fecha</th>
                <th>Estado</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {data.recent.map((invoice) => (
                <tr key={invoice.id}>
                  <td>
                    <Link
                      to={`/facturas/${invoice.id}`}
                      className="mono font-semibold text-brand hover:underline"
                    >
                      {invoice.number ?? 'Borrador'}
                    </Link>
                  </td>
                  <td className="text-slate-700">{invoice.clientName}</td>
                  <td className="whitespace-nowrap text-muted">{invoice.issueDate}</td>
                  <td>
                    <StatusBadge status={invoice.status as InvoiceStatus} />
                  </td>
                  <td className="mono whitespace-nowrap text-right font-semibold text-ink">
                    {formatMoney(invoice.total, invoice.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="divide-y divide-line sm:hidden">
          {data.recent.map((invoice) => (
            <Link
              key={invoice.id}
              to={`/facturas/${invoice.id}`}
              className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-surface"
            >
              <div className="min-w-0">
                <p className="mono text-xs font-semibold text-brand">
                  {invoice.number ?? 'Borrador'}
                </p>
                <p className="truncate text-xs text-slate-600">{invoice.clientName}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="mono text-xs font-semibold text-ink">
                  {formatMoney(invoice.total, invoice.currency)}
                </span>
                <StatusBadge status={invoice.status as InvoiceStatus} />
              </div>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  )
}

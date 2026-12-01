import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react'
import { api, ApiError } from '@/lib/api'
import { addDaysISO, todayISO } from '@/lib/format'
import {
  centsToInput,
  computeLine,
  computeTotals,
  formatMoney,
  parseMoneyInput,
  taxOptions,
} from '@/lib/money'
import { Card, Field, PageHeader, Spinner } from '@/components/ui'
import { toast } from '@/store/toast'
import type { InvoiceInput } from '@/lib/types'

interface DraftLine {
  key: string
  productId: string
  description: string
  quantity: string
  unitPrice: string
  taxRate: number
}

function emptyLine(): DraftLine {
  return {
    key: crypto.randomUUID(),
    productId: '',
    description: '',
    quantity: '1',
    unitPrice: '',
    taxRate: 1600,
  }
}

export default function InvoiceEditor() {
  const { id } = useParams<{ id: string }>()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: () => api.listClients() })
  const { data: products } = useQuery({ queryKey: ['products'], queryFn: () => api.listProducts() })
  const { data: invoice, isLoading } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => api.getInvoice(id as string),
    enabled: isEdit,
  })

  const [clientId, setClientId] = useState('')
  const [issueDate, setIssueDate] = useState(todayISO())
  const [dueDate, setDueDate] = useState(addDaysISO(todayISO(), 15))
  const [currency, setCurrency] = useState('USD')
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState<DraftLine[]>([emptyLine()])
  const [hydrated, setHydrated] = useState(!isEdit)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!invoice || hydrated) return
    if (invoice.status !== 'draft') {
      navigate(`/facturas/${invoice.id}`, { replace: true })
      return
    }
    setClientId(invoice.clientId)
    setIssueDate(invoice.issueDate)
    setDueDate(invoice.dueDate ?? '')
    setCurrency(invoice.currency)
    setNotes(invoice.notes ?? '')
    setLines(
      (invoice.items ?? []).map((item) => ({
        key: item.id,
        productId: item.productId ?? '',
        description: item.description,
        quantity: String(item.quantity),
        unitPrice: centsToInput(item.unitPrice),
        taxRate: item.taxRate,
      })),
    )
    setHydrated(true)
  }, [invoice, hydrated, navigate])

  useEffect(() => {
    if (!isEdit && clients && clients.length > 0 && !clientId) {
      setClientId(clients[0].id)
    }
  }, [clients, clientId, isEdit])

  const totals = useMemo(
    () =>
      computeTotals(
        lines.map((line) => ({
          description: line.description,
          quantity: Number(line.quantity) || 0,
          unitPrice: parseMoneyInput(line.unitPrice),
          taxRate: line.taxRate,
        })),
      ),
    [lines],
  )

  const updateLine = (key: string, patch: Partial<DraftLine>) => {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)))
  }

  const pickProduct = (key: string, productId: string) => {
    const product = products?.find((entry) => entry.id === productId)
    if (!product) {
      updateLine(key, { productId: '' })
      return
    }
    updateLine(key, {
      productId,
      description: product.name,
      unitPrice: centsToInput(product.unitPrice),
      taxRate: product.taxRate,
    })
  }

  const save = useMutation({
    mutationFn: (payload: InvoiceInput) =>
      isEdit ? api.updateInvoice(id as string, payload) : api.createInvoice(payload),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoice', result.id] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast(isEdit ? 'Factura actualizada.' : 'Borrador creado.')
      navigate(`/facturas/${result.id}`)
    },
    onError: (cause) =>
      toast(cause instanceof ApiError ? cause.message : 'No se pudo guardar la factura.', 'error'),
  })

  const submit = () => {
    setError('')
    if (!clientId) {
      setError('Selecciona un cliente.')
      return
    }
    if (!issueDate) {
      setError('Indica la fecha de emisión.')
      return
    }
    const items = lines
      .filter((line) => line.description.trim() && Number(line.quantity) > 0)
      .map((line) => ({
        productId: line.productId || null,
        description: line.description.trim(),
        quantity: Number(line.quantity),
        unitPrice: parseMoneyInput(line.unitPrice),
        taxRate: line.taxRate,
      }))

    if (items.length === 0) {
      setError('Agrega al menos una línea con descripción y cantidad.')
      return
    }

    save.mutate({
      clientId,
      issueDate,
      dueDate: dueDate || null,
      currency,
      notes: notes || null,
      items,
    })
  }

  if (isEdit && (isLoading || !hydrated)) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="fade-in">
      <PageHeader
        title={isEdit ? 'Editar factura' : 'Nueva factura'}
        subtitle="Agrega las líneas y el sistema calcula subtotal, impuestos y total."
        actions={
          <Link to="/facturas" className="btn btn-outline">
            <ArrowLeft className="size-4" />
            Volver
          </Link>
        }
      />

      {error ? (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="min-w-0 space-y-4 xl:col-span-2">
          <Card className="p-5">
            <h2 className="mb-4 font-semibold text-ink">Datos de la factura</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Cliente" required htmlFor="invoice-client">
                  <select
                    id="invoice-client"
                    className="select"
                    value={clientId}
                    onChange={(event) => setClientId(event.target.value)}
                  >
                    <option value="">Selecciona un cliente</option>
                    {(clients ?? []).map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                        {client.taxId ? ` · ${client.taxId}` : ''}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label="Fecha de emisión" required htmlFor="invoice-date">
                <input
                  id="invoice-date"
                  type="date"
                  className="input"
                  value={issueDate}
                  onChange={(event) => setIssueDate(event.target.value)}
                />
              </Field>
              <Field label="Vencimiento" htmlFor="invoice-due">
                <input
                  id="invoice-due"
                  type="date"
                  className="input"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                />
              </Field>
              <Field label="Moneda" htmlFor="invoice-currency">
                <select
                  id="invoice-currency"
                  className="select"
                  value={currency}
                  onChange={(event) => setCurrency(event.target.value)}
                >
                  <option value="USD">USD · Dólar</option>
                  <option value="EUR">EUR · Euro</option>
                </select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="Notas" hint="Aparecen al pie del PDF." htmlFor="invoice-notes">
                  <textarea
                    id="invoice-notes"
                    className="textarea"
                    placeholder="Condiciones de pago, datos bancarios…"
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                  />
                </Field>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-ink">Líneas</h2>
                <p className="text-xs text-muted">Selecciona un producto o escribe una línea libre.</p>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setLines((current) => [...current, emptyLine()])}
              >
                <Plus className="size-3.5" />
                Agregar línea
              </button>
            </div>

            <div className="table-wrap -mx-5">
              <table>
                <thead>
                  <tr>
                    <th className="min-w-[9rem]">Producto</th>
                    <th className="min-w-[12rem]">Descripción</th>
                    <th className="w-20">Cant.</th>
                    <th className="w-28">Precio</th>
                    <th className="w-24">Imp.</th>
                    <th className="w-28 text-right">Total</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line) => {
                    const lineTotal = computeLine({
                      description: line.description,
                      quantity: Number(line.quantity) || 0,
                      unitPrice: parseMoneyInput(line.unitPrice),
                      taxRate: line.taxRate,
                    }).lineTotal
                    return (
                      <tr key={line.key}>
                        <td>
                          <select
                            className="select h-9 py-1 text-xs"
                            value={line.productId}
                            onChange={(event) => pickProduct(line.key, event.target.value)}
                            aria-label="Producto de la línea"
                          >
                            <option value="">Línea libre</option>
                            {(products ?? []).map((product) => (
                              <option key={product.id} value={product.id}>
                                {product.sku} · {product.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            className="input h-9 py-1 text-xs"
                            value={line.description}
                            onChange={(event) => updateLine(line.key, { description: event.target.value })}
                            placeholder="Descripción del servicio"
                            aria-label="Descripción de la línea"
                          />
                        </td>
                        <td>
                          <input
                            className="input h-9 py-1 text-right text-xs"
                            inputMode="decimal"
                            value={line.quantity}
                            onChange={(event) => updateLine(line.key, { quantity: event.target.value })}
                            aria-label="Cantidad"
                          />
                        </td>
                        <td>
                          <input
                            className="input h-9 py-1 text-right text-xs"
                            inputMode="decimal"
                            value={line.unitPrice}
                            onChange={(event) => updateLine(line.key, { unitPrice: event.target.value })}
                            placeholder="0.00"
                            aria-label="Precio unitario"
                          />
                        </td>
                        <td>
                          <select
                            className="select h-9 py-1 text-xs"
                            value={line.taxRate}
                            onChange={(event) => updateLine(line.key, { taxRate: Number(event.target.value) })}
                            aria-label="Impuesto de la línea"
                          >
                            {taxOptions.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="mono whitespace-nowrap text-right text-xs font-semibold text-ink">
                          {formatMoney(lineTotal, currency)}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon size-8 hover:!text-danger"
                            onClick={() =>
                              setLines((current) =>
                                current.length === 1 ? [emptyLine()] : current.filter((entry) => entry.key !== line.key),
                              )
                            }
                            aria-label="Quitar línea"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[0.7rem] text-muted sm:hidden">
              Desliza la tabla horizontalmente para ver todas las columnas.
            </p>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card className="p-5">
            <h2 className="font-semibold text-ink">Resumen</h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="mono font-medium text-ink">{formatMoney(totals.subtotal, currency)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Impuestos</dt>
                <dd className="mono font-medium text-ink">{formatMoney(totals.taxTotal, currency)}</dd>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-3">
                <dt className="font-semibold text-ink">Total</dt>
                <dd className="mono text-lg font-bold text-brand">{formatMoney(totals.total, currency)}</dd>
              </div>
            </dl>

            <button
              type="button"
              className="btn btn-primary mt-5 w-full"
              onClick={submit}
              disabled={save.isPending}
            >
              {save.isPending ? (
                <Spinner className="size-4 border-white/40 border-t-white" />
              ) : (
                <Save className="size-4" />
              )}
              {isEdit ? 'Guardar cambios' : 'Guardar borrador'}
            </button>
            <p className="mt-2 text-center text-[0.7rem] leading-relaxed text-muted">
              La numeración se asigna al emitir la factura, no al crear el borrador.
            </p>
          </Card>

          <Card className="bg-teal-50/60 p-5">
            <h3 className="text-sm font-semibold text-teal-900">Buenas prácticas</h3>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-teal-900/80">
              <li>· Verifica el RIF del cliente antes de emitir.</li>
              <li>· Los borradores se pueden editar; las emitidas no.</li>
              <li>· Anular no elimina: conserva el registro fiscal.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { Boxes, Pencil, Plus, Search, Tag, Trash2 } from 'lucide-react'
import { api, ApiError } from '@/lib/api'
import { Card, ConfirmDialog, EmptyState, Field, Modal, PageHeader, Spinner } from '@/components/ui'
import { centsToInput, formatMoney, parseMoneyInput, taxOptions } from '@/lib/money'
import { toast } from '@/store/toast'
import type { Product } from '@/lib/types'

const productSchema = z.object({
  sku: z.string().min(1, 'El SKU es obligatorio').max(40),
  name: z.string().min(1, 'El nombre es obligatorio').max(120),
  description: z.string().max(300).optional(),
  unit: z.string().min(1, 'Indica la unidad').max(20),
  price: z
    .string()
    .min(1, 'Indica el precio')
    .refine((value) => parseMoneyInput(value) >= 0, 'Precio inválido'),
  taxRate: z.number().int().min(0).max(10_000),
})

type ProductValues = z.infer<typeof productSchema>

export default function Products() {
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Product | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null)

  const { data: products, isLoading } = useQuery({ queryKey: ['products'], queryFn: () => api.listProducts() })

  const form = useForm<ProductValues>({
    resolver: zodResolver(productSchema),
    defaultValues: { sku: '', name: '', description: '', unit: 'unidad', price: '', taxRate: 1600 },
  })

  useEffect(() => {
    if (!formOpen) return
    if (editing) {
      form.reset({
        sku: editing.sku,
        name: editing.name,
        description: editing.description ?? '',
        unit: editing.unit,
        price: centsToInput(editing.unitPrice),
        taxRate: editing.taxRate,
      })
    } else {
      form.reset({ sku: '', name: '', description: '', unit: 'unidad', price: '', taxRate: 1600 })
    }
  }, [formOpen, editing, form])

  const save = useMutation({
    mutationFn: async (values: ProductValues) => {
      const payload = {
        sku: values.sku,
        name: values.name,
        description: values.description || null,
        unit: values.unit,
        unitPrice: parseMoneyInput(values.price),
        taxRate: values.taxRate,
        active: true,
      }
      return editing ? api.updateProduct(editing.id, payload) : api.createProduct(payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast(editing ? 'Producto actualizado.' : 'Producto registrado.')
      setFormOpen(false)
      setEditing(null)
    },
    onError: (error) => toast(error instanceof ApiError ? error.message : 'No se pudo guardar.', 'error'),
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast('Producto desactivado.', 'info')
      setPendingDelete(null)
    },
    onError: (error) => {
      toast(error instanceof ApiError ? error.message : 'No se pudo desactivar.', 'error')
      setPendingDelete(null)
    },
  })

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return (products ?? []).filter(
      (product) =>
        !term ||
        product.name.toLowerCase().includes(term) ||
        product.sku.toLowerCase().includes(term),
    )
  }, [products, query])

  return (
    <div className="fade-in">
      <PageHeader
        title="Productos y servicios"
        subtitle="Catálogo usado para construir las líneas de cada factura."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            <Plus className="size-4" />
            Nuevo producto
          </button>
        }
      />

      <Card className="mb-4 p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nombre o SKU…"
            aria-label="Buscar productos"
          />
        </div>
      </Card>

      <Card>
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="Sin productos"
            description="Crea tu catálogo para agilizar la creación de facturas."
            action={
              <button type="button" className="btn btn-primary" onClick={() => setFormOpen(true)}>
                <Plus className="size-4" />
                Nuevo producto
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>SKU</th>
                  <th>Unidad</th>
                  <th className="text-right">Precio</th>
                  <th className="text-right">Impuesto</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-amber-50 text-warn">
                          <Tag className="size-4" />
                        </span>
                        <div>
                          <p className="font-semibold text-ink">{product.name}</p>
                          {product.description ? (
                            <p className="max-w-xs truncate text-[0.72rem] text-muted">{product.description}</p>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="mono text-[0.78rem] text-slate-600">{product.sku}</td>
                    <td className="text-[0.82rem] text-slate-600">{product.unit}</td>
                    <td className="mono whitespace-nowrap text-right font-semibold text-ink">
                      {formatMoney(product.unitPrice)}
                    </td>
                    <td className="whitespace-nowrap text-right text-[0.82rem] text-slate-600">
                      {(product.taxRate / 100).toFixed(0)} %
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            setEditing(product)
                            setFormOpen(true)
                          }}
                        >
                          <Pencil className="size-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm hover:!text-danger"
                          onClick={() => setPendingDelete(product)}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={formOpen}
        title={editing ? 'Editar producto' : 'Nuevo producto'}
        description="El precio se guarda en centavos para evitar errores de redondeo."
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        size="lg"
      >
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={form.handleSubmit((values) => save.mutate(values))}
        >
          <Field label="SKU" required error={form.formState.errors.sku?.message} htmlFor="product-sku">
            <input id="product-sku" className="input font-mono uppercase" placeholder="DIS-WEB" {...form.register('sku')} />
          </Field>
          <Field label="Unidad" required error={form.formState.errors.unit?.message} htmlFor="product-unit">
            <input id="product-unit" className="input" placeholder="hora, mes, proyecto" {...form.register('unit')} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Nombre" required error={form.formState.errors.name?.message} htmlFor="product-name">
              <input id="product-name" className="input" placeholder="Diseño de sitio web" {...form.register('name')} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Descripción" error={form.formState.errors.description?.message} htmlFor="product-description">
              <textarea id="product-description" className="textarea" placeholder="Detalle del servicio" {...form.register('description')} />
            </Field>
          </div>
          <Field
            label="Precio unitario"
            required
            hint="Puedes escribir 1250,50 o 1250.50"
            error={form.formState.errors.price?.message}
            htmlFor="product-price"
          >
            <input id="product-price" className="input mono" placeholder="1250.00" {...form.register('price')} />
          </Field>
          <Field label="Impuesto" required error={form.formState.errors.taxRate?.message} htmlFor="product-tax">
            <select id="product-tax" className="select" {...form.register('taxRate', { valueAsNumber: true })}>
              {taxOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setFormOpen(false)
                setEditing(null)
              }}
            >
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={save.isPending}>
              {save.isPending ? <Spinner className="size-4 border-white/40 border-t-white" /> : null}
              {editing ? 'Guardar cambios' : 'Registrar producto'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Desactivar producto"
        message={`¿Desactivar ${pendingDelete?.name ?? ''}? Dejará de aparecer al crear facturas, pero se conserva en las facturas existentes.`}
        confirmLabel="Desactivar"
        onConfirm={() => pendingDelete && remove.mutate(pendingDelete.id)}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  )
}

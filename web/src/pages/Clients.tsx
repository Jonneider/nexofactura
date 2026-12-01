import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { Building2, Mail, MapPin, Pencil, Phone, Plus, Search, Trash2, Users } from 'lucide-react'
import { api, ApiError } from '@/lib/api'
import { Card, ConfirmDialog, EmptyState, Field, Modal, PageHeader, Spinner } from '@/components/ui'
import { toast } from '@/store/toast'
import type { Client } from '@/lib/types'

const clientSchema = z.object({
  name: z.string().min(1, 'El nombre es obligatorio').max(120),
  taxId: z.string().max(40).optional(),
  email: z.union([z.email('Correo inválido'), z.literal('')]).optional(),
  phone: z.string().max(40).optional(),
  city: z.string().max(80).optional(),
  address: z.string().max(200).optional(),
  notes: z.string().max(500).optional(),
})

type ClientValues = z.infer<typeof clientSchema>

export default function Clients() {
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Client | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Client | null>(null)

  const { data: clients, isLoading } = useQuery({ queryKey: ['clients'], queryFn: () => api.listClients() })

  const form = useForm<ClientValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: { name: '', taxId: '', email: '', phone: '', city: '', address: '', notes: '' },
  })

  useEffect(() => {
    if (!formOpen) return
    if (editing) {
      form.reset({
        name: editing.name,
        taxId: editing.taxId ?? '',
        email: editing.email ?? '',
        phone: editing.phone ?? '',
        city: editing.city ?? '',
        address: editing.address ?? '',
        notes: editing.notes ?? '',
      })
    } else {
      form.reset({ name: '', taxId: '', email: '', phone: '', city: '', address: '', notes: '' })
    }
  }, [formOpen, editing, form])

  const save = useMutation({
    mutationFn: async (values: ClientValues) => {
      const payload = {
        name: values.name,
        taxId: values.taxId || null,
        email: values.email || null,
        phone: values.phone || null,
        city: values.city || null,
        address: values.address || null,
        notes: values.notes || null,
      }
      return editing ? api.updateClient(editing.id, payload) : api.createClient(payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast(editing ? 'Cliente actualizado.' : 'Cliente registrado.')
      setFormOpen(false)
      setEditing(null)
    },
    onError: (error) => toast(error instanceof ApiError ? error.message : 'No se pudo guardar.', 'error'),
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteClient(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast('Cliente archivado.', 'info')
      setPendingDelete(null)
    },
    onError: (error) => {
      toast(error instanceof ApiError ? error.message : 'No se pudo archivar.', 'error')
      setPendingDelete(null)
    },
  })

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return (clients ?? []).filter(
      (client) =>
        !term ||
        client.name.toLowerCase().includes(term) ||
        (client.email ?? '').toLowerCase().includes(term) ||
        (client.taxId ?? '').toLowerCase().includes(term),
    )
  }, [clients, query])

  return (
    <div className="fade-in">
      <PageHeader
        title="Clientes"
        subtitle="Directorio de clientes con datos fiscales y de contacto."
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
            Nuevo cliente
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
            placeholder="Buscar por nombre, correo o RIF…"
            aria-label="Buscar clientes"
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
            icon={Users}
            title="Sin clientes"
            description="Registra tu primer cliente para poder emitir facturas."
            action={
              <button type="button" className="btn btn-primary" onClick={() => setFormOpen(true)}>
                <Plus className="size-4" />
                Nuevo cliente
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Contacto</th>
                  <th>Ubicación</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((client) => (
                  <tr key={client.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-teal-50 text-brand">
                          <Building2 className="size-4" />
                        </span>
                        <div>
                          <p className="font-semibold text-ink">{client.name}</p>
                          <p className="font-mono text-[0.7rem] text-muted">{client.taxId ?? 'Sin RIF'}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="space-y-0.5 text-[0.8rem] text-slate-600">
                        {client.email ? (
                          <p className="flex items-center gap-1.5">
                            <Mail className="size-3 text-slate-400" /> {client.email}
                          </p>
                        ) : null}
                        {client.phone ? (
                          <p className="flex items-center gap-1.5">
                            <Phone className="size-3 text-slate-400" /> {client.phone}
                          </p>
                        ) : null}
                        {!client.email && !client.phone ? <span className="text-muted">—</span> : null}
                      </div>
                    </td>
                    <td className="text-[0.82rem] text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="size-3.5 text-slate-400" />
                        {client.city ?? '—'}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            setEditing(client)
                            setFormOpen(true)
                          }}
                        >
                          <Pencil className="size-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm hover:!text-danger"
                          onClick={() => setPendingDelete(client)}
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
        title={editing ? 'Editar cliente' : 'Nuevo cliente'}
        description="Los datos fiscales se usan en la factura y el PDF."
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
          <div className="sm:col-span-2">
            <Field label="Nombre o razón social" required error={form.formState.errors.name?.message} htmlFor="client-name">
              <input id="client-name" className="input" placeholder="Ej. Estudio Aurora C.A." {...form.register('name')} />
            </Field>
          </div>
          <Field label="RIF / CI" error={form.formState.errors.taxId?.message} htmlFor="client-tax">
            <input id="client-tax" className="input font-mono" placeholder="J-40112233-4" {...form.register('taxId')} />
          </Field>
          <Field label="Ciudad" error={form.formState.errors.city?.message} htmlFor="client-city">
            <input id="client-city" className="input" placeholder="Caracas" {...form.register('city')} />
          </Field>
          <Field label="Correo" error={form.formState.errors.email?.message} htmlFor="client-email">
            <input id="client-email" type="email" className="input" placeholder="compras@empresa.com" {...form.register('email')} />
          </Field>
          <Field label="Teléfono" error={form.formState.errors.phone?.message} htmlFor="client-phone">
            <input id="client-phone" className="input" placeholder="+58 212 555 0000" {...form.register('phone')} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Dirección" error={form.formState.errors.address?.message} htmlFor="client-address">
              <input id="client-address" className="input" placeholder="Calle, edificio, oficina" {...form.register('address')} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Notas" error={form.formState.errors.notes?.message} htmlFor="client-notes">
              <textarea id="client-notes" className="textarea" placeholder="Condiciones de pago, contacto alterno…" {...form.register('notes')} />
            </Field>
          </div>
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
              {editing ? 'Guardar cambios' : 'Registrar cliente'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Archivar cliente"
        message={`¿Archivar a ${pendingDelete?.name ?? ''}? Dejará de aparecer en el directorio. Los clientes con facturas asociadas no se pueden archivar.`}
        confirmLabel="Archivar"
        onConfirm={() => pendingDelete && remove.mutate(pendingDelete.id)}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  )
}

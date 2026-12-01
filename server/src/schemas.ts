import { z } from 'zod'

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Usa el formato AAAA-MM-DD')

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.email(),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(100),
})

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
})

export const clientSchema = z.object({
  name: z.string().min(1, 'El nombre es obligatorio').max(120),
  taxId: z.string().max(40).optional().nullable(),
  email: z.union([z.email(), z.literal('')]).optional().nullable(),
  phone: z.string().max(40).optional().nullable(),
  address: z.string().max(200).optional().nullable(),
  city: z.string().max(80).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
})

export const productSchema = z.object({
  sku: z.string().min(1, 'El SKU es obligatorio').max(40),
  name: z.string().min(1, 'El nombre es obligatorio').max(120),
  description: z.string().max(300).optional().nullable(),
  unit: z.string().min(1).max(20).default('unidad'),
  unitPrice: z.number().int('El precio debe estar en centavos').min(0),
  taxRate: z.number().int().min(0).max(10_000).default(1600),
  active: z.boolean().default(true),
})

export const invoiceItemSchema = z.object({
  productId: z.string().optional().nullable(),
  description: z.string().min(1, 'Describe la línea').max(200),
  quantity: z.number().positive('La cantidad debe ser mayor que cero').max(100_000),
  unitPrice: z.number().int().min(0),
  taxRate: z.number().int().min(0).max(10_000),
})

export const invoiceSchema = z.object({
  clientId: z.string().min(1, 'Selecciona un cliente'),
  issueDate: isoDate,
  dueDate: isoDate.optional().nullable(),
  currency: z.string().length(3).default('USD'),
  notes: z.string().max(600).optional().nullable(),
  items: z.array(invoiceItemSchema).min(1, 'Agrega al menos una línea'),
})

export const invoiceFilterSchema = z.object({
  status: z.enum(['draft', 'issued', 'paid', 'void']).optional(),
  q: z.string().max(120).optional(),
  clientId: z.string().optional(),
})

export type ClientInput = z.infer<typeof clientSchema>
export type ProductInput = z.infer<typeof productSchema>
export type InvoiceInput = z.infer<typeof invoiceSchema>

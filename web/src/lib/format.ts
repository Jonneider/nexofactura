import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  try {
    return format(parseISO(iso.slice(0, 10)), 'dd MMM yyyy', { locale: es })
  } catch {
    return iso
  }
}

export function formatMonth(month: string): string {
  try {
    return format(parseISO(`${month}-01`), 'MMM', { locale: es })
  } catch {
    return month
  }
}

export function todayISO(): string {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

export function addDaysISO(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00`)
  date.setDate(date.getDate() + days)
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

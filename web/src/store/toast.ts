import { useSyncExternalStore } from 'react'

export type ToastTone = 'ok' | 'error' | 'info'

export interface Toast {
  id: string
  message: string
  tone: ToastTone
}

let toasts: Toast[] = []
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function dismissToast(id: string): void {
  toasts = toasts.filter((toast) => toast.id !== id)
  emit()
}

export function toast(message: string, tone: ToastTone = 'ok'): void {
  const id = crypto.randomUUID()
  toasts = [...toasts, { id, message, tone }]
  emit()
  window.setTimeout(() => dismissToast(id), 4200)
}

export function useToasts(): Toast[] {
  return useSyncExternalStore(subscribe, () => toasts, () => toasts)
}

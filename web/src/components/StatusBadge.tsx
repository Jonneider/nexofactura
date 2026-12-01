import { statusLabels, statusTones } from '@/lib/money'
import type { InvoiceStatus } from '@/lib/types'

export default function StatusBadge({ status }: { status: InvoiceStatus }) {
  return <span className={`badge ${statusTones[status]}`}>{statusLabels[status]}</span>
}

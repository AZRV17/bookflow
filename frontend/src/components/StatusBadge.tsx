import type { BookingStatus } from '../types'

const STATUS_META: Record<
  BookingStatus,
  { label: string; dot: string; badge: string }
> = {
  pending: {
    label: 'Ожидает подтверждения',
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-800 border-amber-200/80',
  },
  confirmed: {
    label: 'Подтверждена',
    dot: 'bg-emerald-600',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  },
  completed: {
    label: 'Завершена',
    dot: 'bg-zinc-400',
    badge: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  },
  cancelled: {
    label: 'Отменена',
    dot: 'bg-rose-500',
    badge: 'bg-rose-50 text-rose-700 border-rose-200/80',
  },
}

interface StatusBadgeProps {
  status: BookingStatus
  compact?: boolean
}

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const meta = STATUS_META[status]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      } ${meta.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {compact && status === 'pending' ? 'Ожидает' : meta.label}
    </span>
  )
}

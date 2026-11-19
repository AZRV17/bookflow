import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { DayOff, DaySchedule } from '../types'
import { formatMonthYearRu, parseDateStr, toDateStr, todayDateStr, WEEKDAY_SHORT_RU, WEEKDAY_ORDER } from '../utils/date'
import { isDateWorking } from '../utils/slots'

interface MiniCalendarProps {
  selectedDate: string
  onSelectDate: (date: string) => void
  weeklySchedule: DaySchedule[]
  daysOff: DayOff[]
  disablePast?: boolean
}

export function MiniCalendar({
  selectedDate,
  onSelectDate,
  weeklySchedule,
  daysOff,
  disablePast = true,
}: MiniCalendarProps) {
  const initial = parseDateStr(selectedDate)
  const [viewYear, setViewYear] = useState(initial.getFullYear())
  const [viewMonth, setViewMonth] = useState(initial.getMonth())

  const today = todayDateStr()
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1)
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  // Monday-based offset: Mon=0 .. Sun=6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7

  const cells: Array<{ dateStr: string; dayNum: number } | null> = []
  for (let i = 0; i < startOffset; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      dateStr: toDateStr(new Date(viewYear, viewMonth, d)),
      dayNum: d,
    })
  }

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1)
      setViewMonth(11)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1)
      setViewMonth(0)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  return (
    <div className="select-none">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold text-zinc-900">
          {formatMonthYearRu(viewYear, viewMonth)}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Предыдущий месяц"
            className="rounded-md border border-zinc-200 p-1 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Следующий месяц"
            className="rounded-md border border-zinc-200 p-1 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mb-1.5 grid grid-cols-7 text-center">
        {WEEKDAY_ORDER.map((dow) => (
          <div key={dow} className="py-1 text-[11px] font-medium uppercase tracking-wide text-zinc-400">
            {WEEKDAY_SHORT_RU[dow]}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} className="h-9" />
          const isPast = disablePast && cell.dateStr < today
          const working = isDateWorking(cell.dateStr, weeklySchedule, daysOff)
          const disabled = isPast || !working
          const isSelected = cell.dateStr === selectedDate
          const isToday = cell.dateStr === today

          return (
            <button
              key={cell.dateStr}
              type="button"
              disabled={disabled}
              onClick={() => onSelectDate(cell.dateStr)}
              className={`relative flex h-9 items-center justify-center rounded-lg text-sm font-medium tabular-nums transition-all ${
                isSelected
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : disabled
                  ? 'cursor-not-allowed text-zinc-300'
                  : 'text-zinc-800 hover:bg-emerald-50 hover:text-emerald-700'
              }`}
            >
              {cell.dayNum}
              {isToday && !isSelected && (
                <span className="absolute bottom-1 h-1 w-1 rounded-full bg-emerald-600" />
              )}
            </button>
          )
        })}
      </div>

      <div className="mt-3 flex items-center gap-4 border-t border-zinc-100 pt-2.5 text-[11px] text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-600" />
          Выбрано
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-zinc-200" />
          Выходной / недоступно
        </span>
      </div>
    </div>
  )
}

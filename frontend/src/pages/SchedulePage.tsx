import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Phone,
  Clock,
  Check,
  CalendarClock,
  XCircle,
  CheckCheck,
  Lock,
  ExternalLink,
  UserRound,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import {
  useBookings,
  useCreateManualBookingMutation,
  useRescheduleBookingMutation,
  useScheduleConfig,
  useServices,
  useUpdateBookingStatusMutation,
} from '../api/hooks'
import type { Booking } from '../types'
import {
  addDays,
  formatDateLongRu,
  formatDateShortRu,
  formatDuration,
  formatPrice,
  formatWeekRangeRu,
  getDayOfWeek,
  getWeekDates,
  parseDateStr,
  todayDateStr,
  WEEKDAY_SHORT_RU,
} from '../utils/date'
import { calculateAvailableSlots } from '../utils/slots'
import { StatusBadge } from '../components/StatusBadge'
import { Modal } from '../components/Modal'

type ViewMode = 'day' | 'week'

export function SchedulePage() {
  const { showToast } = useApp()
  const { data: services = [] } = useServices()
  const { data: scheduleConfig } = useScheduleConfig()
  const { data: bookings = [], isLoading } = useBookings()

  const createManualMutation = useCreateManualBookingMutation(showToast)
  const updateStatusMutation = useUpdateBookingStatusMutation(showToast)
  const rescheduleMutation = useRescheduleBookingMutation(showToast)

  const weeklySchedule = scheduleConfig?.weeklySchedule ?? []
  const daysOff = scheduleConfig?.daysOff ?? []
  const blockedIntervals = scheduleConfig?.blockedIntervals ?? []

  const today = todayDateStr()
  const [viewMode, setViewMode] = useState<ViewMode>('day')
  const [selectedDate, setSelectedDate] = useState<string>(today)

  const [activeBookingId, setActiveBookingId] = useState<string | null>(null)
  const [rescheduleMode, setRescheduleMode] = useState(false)
  const [rescheduleDate, setRescheduleDate] = useState(today)
  const [rescheduleSlot, setRescheduleSlot] = useState('')
  const [rescheduleError, setRescheduleError] = useState('')

  const [manualOpen, setManualOpen] = useState(false)
  const [manualDate, setManualDate] = useState(today)
  const [manualServiceId, setManualServiceId] = useState('')
  const [manualSlot, setManualSlot] = useState('')
  const [manualClientName, setManualClientName] = useState('')
  const [manualClientPhone, setManualClientPhone] = useState('')
  const [manualError, setManualError] = useState('')

  const activeBooking = useMemo(
    () => bookings.find((b) => b.id === activeBookingId) ?? null,
    [bookings, activeBookingId]
  )

  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate])

  const dayBookings = useMemo(() => {
    return bookings
      .filter((b) => b.date === selectedDate)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
  }, [bookings, selectedDate])

  const dayBlocks = useMemo(() => {
    return blockedIntervals
      .filter((bl) => bl.date === selectedDate)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
  }, [blockedIntervals, selectedDate])

  const selectedDayOff = daysOff.find((d) => d.date === selectedDate)
  const selectedDaySched = weeklySchedule.find((d) => d.dayOfWeek === getDayOfWeek(selectedDate))

  const dayTimeline = useMemo(() => {
    const items: Array<
      | { kind: 'booking'; time: string; booking: Booking }
      | { kind: 'block'; time: string; id: string; startTime: string; endTime: string; reason: string }
    > = [
      ...dayBookings.map((b) => ({ kind: 'booking' as const, time: b.startTime, booking: b })),
      ...dayBlocks.map((bl) => ({
        kind: 'block' as const,
        time: bl.startTime,
        id: bl.id,
        startTime: bl.startTime,
        endTime: bl.endTime,
        reason: bl.reason,
      })),
    ]
    return items.sort((a, b) => a.time.localeCompare(b.time))
  }, [dayBookings, dayBlocks])

  const defaultDuration = services[0]?.durationMinutes ?? 60
  const quickFreeSlots = useMemo(() => {
    return calculateAvailableSlots({
      date: selectedDate,
      durationMinutes: defaultDuration,
      weeklySchedule,
      daysOff,
      blockedIntervals,
      bookings,
      excludePast: false,
    })
  }, [selectedDate, defaultDuration, weeklySchedule, daysOff, blockedIntervals, bookings])

  const effectiveManualServiceId = manualServiceId || services[0]?.id || ''
  const manualService = services.find((s) => s.id === effectiveManualServiceId) ?? services[0]
  const manualSlotsResult = useMemo(() => {
    if (!manualService) return { slots: [] }
    return calculateAvailableSlots({
      date: manualDate,
      durationMinutes: manualService.durationMinutes,
      weeklySchedule,
      daysOff,
      blockedIntervals,
      bookings,
      excludePast: false,
    })
  }, [manualDate, manualService, weeklySchedule, daysOff, blockedIntervals, bookings])

  const rescheduleSlotsResult = useMemo(() => {
    if (!activeBooking) return { slots: [] }
    return calculateAvailableSlots({
      date: rescheduleDate,
      durationMinutes: activeBooking.durationMinutes,
      weeklySchedule,
      daysOff,
      blockedIntervals,
      bookings,
      excludePast: false,
      ignoreBookingId: activeBooking.id,
    })
  }, [activeBooking, rescheduleDate, weeklySchedule, daysOff, blockedIntervals, bookings])

  const dayStats = useMemo(() => {
    const active = dayBookings.filter((b) => b.status !== 'cancelled')
    const pending = dayBookings.filter((b) => b.status === 'pending').length
    const confirmed = dayBookings.filter((b) => b.status === 'confirmed').length
    const totalSum = active.reduce((acc, b) => acc + b.price, 0)
    return { total: active.length, pending, confirmed, totalSum }
  }, [dayBookings])

  const shiftDate = (dir: -1 | 1) => {
    setSelectedDate((curr) => addDays(curr, viewMode === 'week' ? dir * 7 : dir))
  }

  const openBookingDetails = (booking: Booking) => {
    setActiveBookingId(booking.id)
    setRescheduleMode(false)
    setRescheduleDate(booking.date)
    setRescheduleSlot('')
    setRescheduleError('')
  }

  const openManualModal = (prefillDate?: string, prefillSlot?: string) => {
    const targetDate = prefillDate ?? selectedDate
    setManualDate(targetDate)
    setManualServiceId(services[0]?.id ?? '')
    setManualSlot(prefillSlot ?? '')
    setManualClientName('')
    setManualClientPhone('')
    setManualError('')
    setManualOpen(true)
  }

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!manualService) {
      setManualError('Добавьте хотя бы одну услугу')
      return
    }
    if (!manualSlot) {
      setManualError('Выберите свободное время')
      return
    }
    if (!manualClientName.trim() || !manualClientPhone.trim()) {
      setManualError('Укажите имя и телефон клиента')
      return
    }
    try {
      await createManualMutation.mutateAsync({
        serviceId: manualService.id,
        date: manualDate,
        startTime: manualSlot,
        clientName: manualClientName,
        clientPhone: manualClientPhone,
      })
      setManualOpen(false)
      setSelectedDate(manualDate)
    } catch (err) {
      setManualError(err instanceof Error ? err.message : 'Ошибка создания записи')
    }
  }

  const handleConfirmReschedule = async () => {
    if (!activeBooking) return
    if (!rescheduleSlot) {
      setRescheduleError('Выберите новое свободное время')
      return
    }
    try {
      await rescheduleMutation.mutateAsync({
        id: activeBooking.id,
        date: rescheduleDate,
        startTime: rescheduleSlot,
      })
      setRescheduleMode(false)
      setSelectedDate(rescheduleDate)
    } catch (err) {
      setRescheduleError(err instanceof Error ? err.message : 'Ошибка переноса')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Расписание</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {viewMode === 'day' ? formatDateLongRu(selectedDate) : formatWeekRangeRu(weekDates)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'day'
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              День
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'week'
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Неделя
            </button>
          </div>

          <div className="inline-flex items-center rounded-lg border border-zinc-200 bg-white">
            <button
              type="button"
              onClick={() => shiftDate(-1)}
              aria-label="Назад"
              className="p-2 text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 rounded-l-lg"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(today)}
              className="border-x border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
            >
              Сегодня
            </button>
            <button
              type="button"
              onClick={() => shiftDate(1)}
              aria-label="Вперед"
              className="p-2 text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 rounded-r-lg"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            aria-label="Выбор даты"
            className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-700 tabular-nums focus:border-emerald-600 focus:outline-none"
          />

          <button
            type="button"
            onClick={() => openManualModal()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            <span>Добавить запись</span>
          </button>
        </div>
      </div>

      {viewMode === 'day' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3">
                <div className="text-[11px] font-medium text-zinc-500">Активных визитов</div>
                <div className="mt-1 text-lg font-semibold text-zinc-900 tabular-nums">
                  {dayStats.total}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3">
                <div className="text-[11px] font-medium text-zinc-500">Ожидают ответа</div>
                <div className="mt-1 text-lg font-semibold text-amber-700 tabular-nums">
                  {dayStats.pending}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3">
                <div className="text-[11px] font-medium text-zinc-500">Подтверждено</div>
                <div className="mt-1 text-lg font-semibold text-emerald-700 tabular-nums">
                  {dayStats.confirmed}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3">
                <div className="text-[11px] font-medium text-zinc-500">Сумма визитов</div>
                <div className="mt-1 text-lg font-semibold text-zinc-900 tabular-nums">
                  {formatPrice(dayStats.totalSum)}
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
              <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Визиты на {formatDateShortRu(selectedDate)}
                </span>
                <span className="text-xs text-zinc-500 tabular-nums">
                  {selectedDayOff
                    ? `Выходной: ${selectedDayOff.reason}`
                    : selectedDaySched?.isWorking
                    ? `Рабочие часы: ${selectedDaySched.startTime}–${selectedDaySched.endTime}`
                    : 'Нерабочий день'}
                </span>
              </div>

              {isLoading ? (
                <div className="px-6 py-14 text-center text-sm text-zinc-500">
                  Загрузка расписания...
                </div>
              ) : dayTimeline.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <p className="text-sm font-medium text-zinc-900">На выбранную дату записей нет</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Клиенты могут записаться онлайн, или вы можете внести визит вручную.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {dayTimeline.map((item) => {
                    if (item.kind === 'block') {
                      return (
                        <div
                          key={item.id}
                          className="flex items-center gap-5 bg-zinc-50/80 px-5 py-3 text-zinc-500"
                        >
                          <div className="w-24 shrink-0 text-xs font-medium tabular-nums text-zinc-500">
                            {item.startTime}–{item.endTime}
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <Lock className="h-3.5 w-3.5 text-zinc-400" />
                            <span className="font-medium text-zinc-600">{item.reason}</span>
                            <span className="text-zinc-400">· время заблокировано</span>
                          </div>
                        </div>
                      )
                    }

                    const b = item.booking
                    const isCancelled = b.status === 'cancelled'
                    return (
                      <div
                        key={b.id}
                        onClick={() => openBookingDetails(b)}
                        className={`group flex flex-col justify-between gap-3 px-5 py-4 transition-colors cursor-pointer hover:bg-zinc-50 sm:flex-row sm:items-center ${
                          isCancelled ? 'opacity-60' : ''
                        }`}
                      >
                        <div className="flex items-start gap-5">
                          <div className="w-24 shrink-0 tabular-nums">
                            <div
                              className={`text-sm font-semibold ${
                                isCancelled ? 'line-through text-zinc-400' : 'text-zinc-900'
                              }`}
                            >
                              {b.startTime}
                            </div>
                            <div className="text-xs text-zinc-400">до {b.endTime}</div>
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-zinc-900">
                                {b.clientName}
                              </span>
                              <StatusBadge status={b.status} />
                              {b.createdBy === 'master' && (
                                <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500">
                                  Вручную
                                </span>
                              )}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
                              <span className="font-medium text-zinc-700">{b.serviceName}</span>
                              <span className="tabular-nums">{formatDuration(b.durationMinutes)}</span>
                              <span className="tabular-nums font-medium text-zinc-700">
                                {formatPrice(b.price)}
                              </span>
                            </div>
                            <div className="mt-1 inline-flex items-center gap-1.5 text-xs text-zinc-500 tabular-nums">
                              <Phone className="h-3 w-3 text-zinc-400" />
                              {b.clientPhone}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {b.status === 'pending' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                updateStatusMutation.mutate({ id: b.id, status: 'confirmed' })
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Подтвердить</span>
                            </button>
                          )}
                          <span className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors group-hover:border-zinc-300 group-hover:text-zinc-900">
                            Управлять
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-900">Свободные окна</h2>
                <span className="text-[11px] text-zinc-500">
                  для {formatDuration(defaultDuration)}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                Нажмите на свободный слот, чтобы быстро внести запись клиента вручную
              </p>

              {quickFreeSlots.slots.length === 0 ? (
                <div className="mt-4 rounded-lg border border-dashed border-zinc-200 bg-zinc-50 p-4 text-center text-xs text-zinc-500">
                  {quickFreeSlots.unavailableReason === 'day_off'
                    ? `Выходной (${quickFreeSlots.dayOffReason})`
                    : quickFreeSlots.unavailableReason === 'non_working_day'
                    ? 'Нерабочий день по графику'
                    : 'Свободных слотов на этот день нет'}
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {quickFreeSlots.slots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => openManualModal(selectedDate, slot)}
                      className="rounded-lg border border-zinc-200 bg-white py-2 text-xs font-medium text-zinc-800 tabular-nums transition-all hover:border-emerald-600 hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {viewMode === 'week' && (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="grid grid-cols-7 divide-x divide-zinc-200">
            {weekDates.map((dStr) => {
              const d = parseDateStr(dStr)
              const dow = getDayOfWeek(dStr)
              const isToday = dStr === today
              const isSelected = dStr === selectedDate
              const off = daysOff.find((o) => o.date === dStr)
              const sched = weeklySchedule.find((s) => s.dayOfWeek === dow)
              const working = Boolean(sched?.isWorking) && !off
              const items = bookings
                .filter((b) => b.date === dStr)
                .sort((a, b) => a.startTime.localeCompare(b.startTime))
              const blocks = blockedIntervals.filter((bl) => bl.date === dStr)

              return (
                <div
                  key={dStr}
                  className={`flex min-h-[470px] flex-col ${!working ? 'bg-zinc-50/70' : 'bg-white'}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate(dStr)
                      setViewMode('day')
                    }}
                    className={`border-b border-zinc-200 px-3 py-3 text-left transition-colors hover:bg-zinc-50 ${
                      isSelected ? 'bg-emerald-50/50' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                        {WEEKDAY_SHORT_RU[dow]}
                      </span>
                      {isToday && (
                        <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          Сегодня
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="text-base font-semibold text-zinc-900 tabular-nums">
                        {d.getDate()}
                      </span>
                      <span className="text-[11px] text-zinc-400 tabular-nums">
                        {working && sched ? `${sched.startTime}–${sched.endTime}` : 'Выходной'}
                      </span>
                    </div>
                  </button>

                  <div className="flex-1 space-y-2 p-2">
                    {!working && (
                      <div className="rounded-lg border border-dashed border-zinc-200 px-2.5 py-3 text-center text-[11px] text-zinc-400">
                        {off ? off.reason : 'Нерабочий день'}
                      </div>
                    )}

                    {[
                      ...items.map((b) => ({ kind: 'booking' as const, time: b.startTime, booking: b })),
                      ...blocks.map((bl) => ({ kind: 'block' as const, time: bl.startTime, block: bl })),
                    ]
                      .sort((a, b) => a.time.localeCompare(b.time))
                      .map((entry) => {
                        if (entry.kind === 'block') {
                          const bl = entry.block
                          return (
                            <div
                              key={bl.id}
                              className="rounded-lg border border-dashed border-zinc-200 bg-zinc-50 px-2.5 py-2 text-[11px] text-zinc-500"
                            >
                              <div className="font-medium tabular-nums">
                                {bl.startTime}–{bl.endTime}
                              </div>
                              <div className="truncate text-zinc-400">{bl.reason}</div>
                            </div>
                          )
                        }

                        const b = entry.booking
                        const statusBorder =
                          b.status === 'confirmed'
                            ? 'border-l-emerald-600 bg-emerald-50/40 border-zinc-200'
                            : b.status === 'pending'
                            ? 'border-l-amber-500 bg-amber-50/50 border-amber-200/80'
                            : b.status === 'cancelled'
                            ? 'border-l-rose-400 bg-zinc-50 border-zinc-200 opacity-55'
                            : 'border-l-zinc-400 bg-zinc-50/80 border-zinc-200'

                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => openBookingDetails(b)}
                            className={`w-full rounded-lg border border-l-[3px] p-2.5 text-left transition-all hover:shadow-xs ${statusBorder}`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-semibold text-zinc-900 tabular-nums">
                                {b.startTime}
                              </span>
                              <span className="text-[10px] text-zinc-500 tabular-nums">
                                {b.durationMinutes}м
                              </span>
                            </div>
                            <div className="mt-1 truncate text-xs font-medium text-zinc-900">
                              {b.clientName}
                            </div>
                            <div className="truncate text-[11px] text-zinc-500">{b.serviceName}</div>
                          </button>
                        )
                      })}

                    {working && (
                      <button
                        type="button"
                        onClick={() => openManualModal(dStr)}
                        className="mt-1 flex w-full items-center justify-center gap-1 rounded-lg border border-transparent py-1.5 text-[11px] font-medium text-zinc-400 transition-colors hover:border-zinc-200 hover:bg-zinc-50 hover:text-zinc-700"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Запись</span>
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <Modal
        open={Boolean(activeBooking)}
        onClose={() => {
          setActiveBookingId(null)
          setRescheduleMode(false)
        }}
        title="Управление записью"
        subtitle={activeBooking ? `Код записи: ${activeBooking.token}` : undefined}
      >
        {activeBooking && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <StatusBadge status={activeBooking.status} />
              <Link
                to={`/booking/${activeBooking.token}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
              >
                <span>Страница клиента</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Услуга</span>
                <span className="font-medium text-zinc-900">{activeBooking.serviceName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Дата и время</span>
                <span className="font-medium text-zinc-900 tabular-nums">
                  {formatDateShortRu(activeBooking.date)}, {activeBooking.startTime}–
                  {activeBooking.endTime}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Длительность и цена</span>
                <span className="font-medium text-zinc-900 tabular-nums">
                  {formatDuration(activeBooking.durationMinutes)} ·{' '}
                  {formatPrice(activeBooking.price)}
                </span>
              </div>
              <div className="border-t border-zinc-200/80 pt-2.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-zinc-500">
                  <UserRound className="h-3.5 w-3.5" />
                  Клиент
                </span>
                <span className="font-medium text-zinc-900">{activeBooking.clientName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-zinc-500">
                  <Phone className="h-3.5 w-3.5" />
                  Телефон
                </span>
                <span className="font-medium text-zinc-900 tabular-nums">
                  {activeBooking.clientPhone}
                </span>
              </div>
            </div>

            {rescheduleMode && activeBooking.status !== 'cancelled' && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                <div className="text-xs font-semibold text-zinc-900">
                  Перенос записи на другое время
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600">Новая дата</label>
                  <input
                    type="date"
                    value={rescheduleDate}
                    min={today}
                    onChange={(e) => {
                      setRescheduleDate(e.target.value)
                      setRescheduleSlot('')
                      setRescheduleError('')
                    }}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm tabular-nums focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600">
                    Свободные слоты ({formatDuration(activeBooking.durationMinutes)})
                  </label>
                  {rescheduleSlotsResult.slots.length === 0 ? (
                    <p className="mt-1.5 text-xs text-zinc-500">
                      Нет доступных слотов на выбранную дату
                    </p>
                  ) : (
                    <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                      {rescheduleSlotsResult.slots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => {
                            setRescheduleSlot(slot)
                            setRescheduleError('')
                          }}
                          className={`rounded-md border py-1.5 text-xs font-medium tabular-nums transition-colors ${
                            rescheduleSlot === slot
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-zinc-200 bg-white text-zinc-800 hover:border-emerald-500'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {rescheduleError && <p className="text-xs text-rose-600">{rescheduleError}</p>}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setRescheduleMode(false)}
                    className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmReschedule}
                    disabled={rescheduleMutation.isPending}
                    className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    Подтвердить перенос
                  </button>
                </div>
              </div>
            )}

            {activeBooking.status !== 'cancelled' && activeBooking.status !== 'completed' && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  {activeBooking.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateStatusMutation.mutate({ id: activeBooking.id, status: 'confirmed' })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Подтвердить</span>
                    </button>
                  )}

                  {activeBooking.status === 'confirmed' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateStatusMutation.mutate({ id: activeBooking.id, status: 'completed' })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>Завершить визит</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setRescheduleMode((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    <span>Перенести</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    updateStatusMutation.mutate({ id: activeBooking.id, status: 'cancelled' })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Отменить запись</span>
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Новая запись вручную"
        subtitle="Для клиентов, обратившихся по телефону или лично — время сразу станет недоступно онлайн"
      >
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-zinc-700">Дата</label>
              <input
                type="date"
                value={manualDate}
                onChange={(e) => {
                  setManualDate(e.target.value)
                  setManualSlot('')
                  setManualError('')
                }}
                className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm tabular-nums focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700">Услуга</label>
              <select
                value={effectiveManualServiceId}
                onChange={(e) => {
                  setManualServiceId(e.target.value)
                  setManualSlot('')
                  setManualError('')
                }}
                className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.durationMinutes} мин · {formatPrice(s.price)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-zinc-700">Свободное время</label>
              {manualService && (
                <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDuration(manualService.durationMinutes)}
                </span>
              )}
            </div>
            {manualSlotsResult.slots.length === 0 ? (
              <p className="mt-2 rounded-lg border border-dashed border-zinc-200 bg-zinc-50 p-3 text-center text-xs text-zinc-500">
                На выбранную дату нет свободных слотов для этой услуги
              </p>
            ) : (
              <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-5">
                {manualSlotsResult.slots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      setManualSlot(slot)
                      setManualError('')
                    }}
                    className={`rounded-lg border py-1.5 text-xs font-medium tabular-nums transition-colors ${
                      manualSlot === slot
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-zinc-200 bg-white text-zinc-800 hover:border-emerald-500 hover:bg-emerald-50'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-zinc-700">Имя клиента</label>
              <input
                type="text"
                value={manualClientName}
                onChange={(e) => {
                  setManualClientName(e.target.value)
                  setManualError('')
                }}
                placeholder="Например, Виктор Соколов"
                className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700">Телефон клиента</label>
              <input
                type="tel"
                value={manualClientPhone}
                onChange={(e) => {
                  setManualClientPhone(e.target.value)
                  setManualError('')
                }}
                placeholder="+7 (999) 123-45-67"
                className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm tabular-nums focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          {manualError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {manualError}
            </p>
          )}

          <div className="flex justify-end gap-2.5 border-t border-zinc-100 pt-4">
            <button
              type="button"
              onClick={() => setManualOpen(false)}
              className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={createManualMutation.isPending}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              Сохранить запись
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

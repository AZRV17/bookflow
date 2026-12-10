import React, { useEffect, useState } from 'react'
import { CalendarOff, Clock, Plus, Trash2, Pencil, Check } from 'lucide-react'
import { useApp } from '../context/AppContext'
import {
  useAddBlockedIntervalMutation,
  useAddDayOffMutation,
  useRemoveBlockedIntervalMutation,
  useRemoveDayOffMutation,
  useScheduleConfig,
  useUpdateBlockedIntervalMutation,
  useUpdateWeeklyScheduleMutation,
} from '../api/hooks'
import type { BlockedInterval, DaySchedule } from '../types'
import {
  addDays,
  formatDateWithYearRu,
  todayDateStr,
  WEEKDAY_FULL_RU,
  WEEKDAY_ORDER,
} from '../utils/date'
import { Modal } from '../components/Modal'

const TIME_OPTIONS: string[] = []
for (let h = 7; h <= 23; h++) {
  TIME_OPTIONS.push(`${String(h).padStart(2, '0')}:00`)
  if (h < 23) TIME_OPTIONS.push(`${String(h).padStart(2, '0')}:30`)
}

export function ScheduleSettingsPage() {
  const { showToast } = useApp()
  const { data: config, isLoading } = useScheduleConfig()
  const updateWeekly = useUpdateWeeklyScheduleMutation(showToast)
  const addDayOff = useAddDayOffMutation(showToast)
  const removeDayOff = useRemoveDayOffMutation(showToast)
  const addBlocked = useAddBlockedIntervalMutation(showToast)
  const updateBlocked = useUpdateBlockedIntervalMutation(showToast)
  const removeBlocked = useRemoveBlockedIntervalMutation(showToast)

  const [draftSchedule, setDraftSchedule] = useState<DaySchedule[]>([])
  const [hasUnsaved, setHasUnsaved] = useState(false)

  const [dayOffDate, setDayOffDate] = useState(addDays(todayDateStr(), 5))
  const [dayOffReason, setDayOffReason] = useState('')

  const [blockModalOpen, setBlockModalOpen] = useState(false)
  const [editingBlock, setEditingBlock] = useState<BlockedInterval | null>(null)
  const [blockDate, setBlockDate] = useState(todayDateStr())
  const [blockStart, setBlockStart] = useState('13:00')
  const [blockEnd, setBlockEnd] = useState('14:00')
  const [blockReason, setBlockReason] = useState('')
  const [blockError, setBlockError] = useState('')

  useEffect(() => {
    if (config?.weeklySchedule && !hasUnsaved) {
      setDraftSchedule(config.weeklySchedule)
    }
  }, [config?.weeklySchedule, hasUnsaved])

  const daysOff = config?.daysOff ?? []
  const blockedIntervals = config?.blockedIntervals ?? []

  const updateDay = (dayOfWeek: DaySchedule['dayOfWeek'], patch: Partial<DaySchedule>) => {
    setDraftSchedule((prev) =>
      prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, ...patch } : d))
    )
    setHasUnsaved(true)
  }

  const handleSaveWeekly = async () => {
    await updateWeekly.mutateAsync(draftSchedule)
    setHasUnsaved(false)
  }

  const handleAddDayOff = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dayOffDate) return
    await addDayOff.mutateAsync({ date: dayOffDate, reason: dayOffReason })
    setDayOffReason('')
  }

  const openNewBlock = () => {
    setEditingBlock(null)
    setBlockDate(todayDateStr())
    setBlockStart('13:00')
    setBlockEnd('14:00')
    setBlockReason('')
    setBlockError('')
    setBlockModalOpen(true)
  }

  const openEditBlock = (item: BlockedInterval) => {
    setEditingBlock(item)
    setBlockDate(item.date)
    setBlockStart(item.startTime)
    setBlockEnd(item.endTime)
    setBlockReason(item.reason)
    setBlockError('')
    setBlockModalOpen(true)
  }

  const handleSaveBlock = async (e: React.FormEvent) => {
    e.preventDefault()
    if (blockEnd <= blockStart) {
      setBlockError('Время окончания должно быть позже времени начала')
      return
    }
    const payload = {
      date: blockDate,
      startTime: blockStart,
      endTime: blockEnd,
      reason: blockReason.trim() || 'Заблокированное время',
    }
    try {
      if (editingBlock) {
        await updateBlocked.mutateAsync({ id: editingBlock.id, data: payload })
      } else {
        await addBlocked.mutateAsync(payload)
      }
      setBlockModalOpen(false)
    } catch (err) {
      setBlockError(err instanceof Error ? err.message : 'Не удалось сохранить блокировку')
    }
  }

  if (isLoading || draftSchedule.length === 0) {
    return <div className="py-16 text-center text-sm text-zinc-500">Загрузка рабочего графика...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Рабочий график</h1>
          <p className="mt-1 text-sm text-zinc-500">
            На основании этих правил система автоматически рассчитывает свободные слоты для клиентов
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveWeekly}
          disabled={updateWeekly.isPending}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
            hasUnsaved
              ? 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
              : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
          }`}
        >
          <Check className="h-4 w-4" />
          <span>{hasUnsaved ? 'Сохранить график' : 'График сохранен'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-xl border border-zinc-200 bg-white">
          <div className="border-b border-zinc-100 px-6 py-4">
            <h2 className="text-sm font-semibold text-zinc-900">Часы работы по дням недели</h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Отметьте рабочие дни и задайте время приема клиентов
            </p>
          </div>

          <div className="divide-y divide-zinc-100">
            {WEEKDAY_ORDER.map((dow) => {
              const day = draftSchedule.find((d) => d.dayOfWeek === dow)
              if (!day) return null
              return (
                <div
                  key={dow}
                  className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5"
                >
                  <label className="flex min-w-[165px] items-center gap-3 cursor-pointer">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={day.isWorking}
                      onClick={() => updateDay(dow, { isWorking: !day.isWorking })}
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        day.isWorking ? 'bg-emerald-600' : 'bg-zinc-200'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                          day.isWorking ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                    <span
                      className={`text-sm font-medium ${
                        day.isWorking ? 'text-zinc-900' : 'text-zinc-400'
                      }`}
                    >
                      {WEEKDAY_FULL_RU[dow]}
                    </span>
                  </label>

                  {day.isWorking ? (
                    <div className="flex items-center gap-2 tabular-nums">
                      <select
                        value={day.startTime}
                        onChange={(e) => updateDay(dow, { startTime: e.target.value })}
                        className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-zinc-800 focus:border-emerald-600 focus:outline-none"
                      >
                        {TIME_OPTIONS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <span className="text-zinc-400">—</span>
                      <select
                        value={day.endTime}
                        onChange={(e) => updateDay(dow, { endTime: e.target.value })}
                        className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-zinc-800 focus:border-emerald-600 focus:outline-none"
                      >
                        {TIME_OPTIONS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <span className="rounded-md bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-500">
                      Нерабочий день
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-xl border border-zinc-200 bg-white">
            <div className="border-b border-zinc-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <CalendarOff className="h-4 w-4 text-zinc-500" />
                <h2 className="text-sm font-semibold text-zinc-900">Отдельные нерабочие даты</h2>
              </div>
              <p className="mt-0.5 text-xs text-zinc-500">
                Отпуск, выходные или обучение — запись на эти даты закрывается полностью
              </p>
            </div>

            <div className="p-5 space-y-4">
              <form onSubmit={handleAddDayOff} className="space-y-2.5">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="date"
                    value={dayOffDate}
                    min={todayDateStr()}
                    onChange={(e) => setDayOffDate(e.target.value)}
                    className="rounded-lg border border-zinc-200 px-3 py-2 text-xs text-zinc-800 tabular-nums focus:border-emerald-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={dayOffReason}
                    onChange={(e) => setDayOffReason(e.target.value)}
                    placeholder="Причина (напр., Отпуск)"
                    className="rounded-lg border border-zinc-200 px-3 py-2 text-xs text-zinc-800 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addDayOff.isPending}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Добавить нерабочую дату</span>
                </button>
              </form>

              <div className="divide-y divide-zinc-100 border-t border-zinc-100">
                {daysOff.length === 0 ? (
                  <p className="pt-3 text-xs text-zinc-400">Нерабочие даты не заданы</p>
                ) : (
                  daysOff.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 py-2.5"
                    >
                      <div>
                        <div className="text-xs font-medium text-zinc-900">
                          {formatDateWithYearRu(item.date)}
                        </div>
                        <div className="text-[11px] text-zinc-500">{item.reason}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeDayOff.mutate(item.id)}
                        title="Удалить дату"
                        className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-zinc-200 bg-white">
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-zinc-500" />
                  <h2 className="text-sm font-semibold text-zinc-900">Блокировки внутри дня</h2>
                </div>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Обеденные перерывы и личные окна
                </p>
              </div>
              <button
                type="button"
                onClick={openNewBlock}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Добавить</span>
              </button>
            </div>

            <div className="divide-y divide-zinc-100 px-5 py-2">
              {blockedIntervals.length === 0 ? (
                <p className="py-4 text-xs text-zinc-400">Заблокированных интервалов нет</p>
              ) : (
                blockedIntervals.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 py-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-zinc-900 tabular-nums">
                          {item.startTime}–{item.endTime}
                        </span>
                        <span className="text-xs text-zinc-500">
                          {formatDateWithYearRu(item.date)}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-500">{item.reason}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditBlock(item)}
                        title="Редактировать"
                        className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-800"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBlocked.mutate(item.id)}
                        title="Удалить"
                        className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      <Modal
        open={blockModalOpen}
        onClose={() => setBlockModalOpen(false)}
        title={editingBlock ? 'Редактировать блокировку' : 'Заблокировать интервал времени'}
        subtitle="Выбранный интервал будет исключен из свободных слотов"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveBlock} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700">Дата</label>
            <input
              type="date"
              value={blockDate}
              onChange={(e) => setBlockDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm tabular-nums focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-zinc-700">Начало</label>
              <select
                value={blockStart}
                onChange={(e) => {
                  setBlockStart(e.target.value)
                  setBlockError('')
                }}
                className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm tabular-nums focus:border-emerald-600 focus:outline-none"
              >
                {TIME_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700">Окончание</label>
              <select
                value={blockEnd}
                onChange={(e) => {
                  setBlockEnd(e.target.value)
                  setBlockError('')
                }}
                className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm tabular-nums focus:border-emerald-600 focus:outline-none"
              >
                {TIME_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700">Комментарий</label>
            <input
              type="text"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Например, Обеденный перерыв"
              className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>
          {blockError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {blockError}
            </p>
          )}
          <div className="flex justify-end gap-2 border-t border-zinc-100 pt-4">
            <button
              type="button"
              onClick={() => setBlockModalOpen(false)}
              className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={addBlocked.isPending || updateBlocked.isPending}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              {editingBlock ? 'Сохранить' : 'Заблокировать'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

import React, { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  MapPin,
  Phone,
  Clock,
  ChevronRight,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Calendar,
  Scissors,
  Send,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import {
  useCreatePublicBookingMutation,
  usePublicMaster,
  usePublicSlots,
} from '../api/hooks'
import type { Booking, Service } from '../types'
import {
  addDays,
  addMinutesToTime,
  formatDateLongRu,
  formatDateShortRu,
  formatDuration,
  formatPrice,
  todayDateStr,
} from '../utils/date'
import { isDateWorking } from '../utils/slots'
import { BrandLogo } from '../components/BrandLogo'
import { MiniCalendar } from '../components/MiniCalendar'

type BookingStep = 1 | 2 | 3 | 4

export function PublicBookingPage() {
  const { slug = '' } = useParams<{ slug: string }>()
  const { showToast } = useApp()

  const { data: publicData, isLoading, isError } = usePublicMaster(slug)
  const createBookingMutation = useCreatePublicBookingMutation(slug)

  const [step, setStep] = useState<BookingStep>(1)
  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>(todayDateStr())
  const [selectedSlot, setSelectedSlot] = useState<string>('')
  const [clientName, setClientName] = useState('')
  const [clientPhone, setClientPhone] = useState('')
  const [error, setError] = useState('')
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)

  const { data: slotResult, isLoading: slotsLoading } = usePublicSlots(
    slug,
    selectedDate,
    selectedService?.id ?? ''
  )

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center text-sm text-zinc-500">
        Загрузка страницы мастера...
      </div>
    )
  }

  if (isError || !publicData) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center px-6 text-center">
        <BrandLogo />
        <h1 className="mt-6 text-lg font-semibold text-zinc-900">Страница мастера не найдена</h1>
        <p className="mt-1.5 text-sm text-zinc-500">
          Проверьте ссылку или войдите в личный кабинет мастера.
        </p>
        <Link
          to="/login"
          className="mt-5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-700"
        >
          Вход для мастеров
        </Link>
      </div>
    )
  }

  const { master: profile, services: visibleServices, weeklySchedule, daysOff } = publicData

  const initials = profile.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const findNearestWorkingDate = () => {
    const start = todayDateStr()
    for (let i = 0; i < 30; i++) {
      const candidate = addDays(start, i)
      if (isDateWorking(candidate, weeklySchedule, daysOff)) {
        return candidate
      }
    }
    return start
  }

  const handleSelectService = (srv: Service) => {
    setSelectedService(srv)
    setSelectedDate(findNearestWorkingDate())
    setSelectedSlot('')
    setStep(2)
  }

  const handleSelectSlot = (slot: string) => {
    setSelectedSlot(slot)
    setError('')
    setStep(3)
  }

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedService || !selectedSlot) return
    if (!clientName.trim() || !clientPhone.trim()) {
      setError('Укажите ваше имя и номер телефона для подтверждения записи')
      return
    }
    setError('')
    try {
      const created = await createBookingMutation.mutateAsync({
        serviceId: selectedService.id,
        date: selectedDate,
        startTime: selectedSlot,
        clientName,
        clientPhone,
      })
      setCreatedBooking(created)
      setStep(4)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось создать запись')
    }
  }

  const handleCopyPersonalLink = async () => {
    if (!createdBooking) return
    const url = `${window.location.origin}/booking/${createdBooking.token}`
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      // ignore
    }
    setCopiedLink(true)
    showToast('Персональная ссылка скопирована')
    window.setTimeout(() => setCopiedLink(false), 2000)
  }

  const resetFlow = () => {
    setStep(1)
    setSelectedService(null)
    setSelectedSlot('')
    setClientName('')
    setClientPhone('')
    setCreatedBooking(null)
    setError('')
  }

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col">
      <header className="border-b border-zinc-200/80 bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <Link to={`/m/${profile.slug}`}>
            <BrandLogo size="sm" />
          </Link>
          <Link
            to="/dashboard/schedule"
            className="text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900"
          >
            Кабинет мастера →
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-start justify-center px-6 py-10">
        {step === 4 && createdBooking ? (
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs">
            <div className="flex flex-col items-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <h1 className="mt-4 text-xl font-semibold tracking-tight text-zinc-900">
                Вы успешно записаны
              </h1>
              <p className="mt-1 text-sm text-zinc-500">
                Заявка отправлена мастеру, выбранное время забронировано за вами
              </p>
            </div>

            <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50/70 p-5 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Мастер</span>
                <span className="font-medium text-zinc-900">{profile.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Услуга</span>
                <span className="font-medium text-zinc-900">{createdBooking.serviceName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Дата и время</span>
                <span className="font-semibold text-zinc-900 tabular-nums">
                  {formatDateShortRu(createdBooking.date)}, {createdBooking.startTime}–
                  {createdBooking.endTime}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Стоимость</span>
                <span className="font-semibold text-zinc-900 tabular-nums">
                  {formatPrice(createdBooking.price)}
                </span>
              </div>
              {profile.address && (
                <div className="flex items-center justify-between border-t border-zinc-200/80 pt-3">
                  <span className="text-zinc-500">Адрес</span>
                  <span className="text-right font-medium text-zinc-800">{profile.address}</span>
                </div>
              )}
            </div>

            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <div className="text-xs font-semibold text-zinc-900">
                Персональная ссылка на вашу запись
              </div>
              <p className="mt-0.5 text-xs text-zinc-600">
                Сохраните ее — по ссылке можно посмотреть детали визита или отменить запись
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <div className="flex-1 truncate rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono text-xs text-zinc-800">
                  {window.location.host}/booking/{createdBooking.token}
                </div>
                <button
                  type="button"
                  onClick={handleCopyPersonalLink}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Скопировано</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Копировать</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={resetFlow}
                className="rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Записаться на другую услугу
              </button>
              <Link
                to={`/booking/${createdBooking.token}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-emerald-700"
              >
                <span>Открыть страницу записи</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="w-full overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="border-b border-zinc-200 bg-zinc-50/50 p-7 lg:col-span-4 lg:border-r lg:border-b-0">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-sm font-semibold text-white">
                    {initials}
                  </span>
                  <div>
                    <h1 className="text-base font-semibold text-zinc-900">{profile.name}</h1>
                    <p className="text-xs text-zinc-500">{profile.specialization}</p>
                  </div>
                </div>

                {profile.bio && (
                  <p className="mt-4 text-xs leading-relaxed text-zinc-600">{profile.bio}</p>
                )}

                <div className="mt-5 space-y-2 border-t border-zinc-200/80 pt-4 text-xs text-zinc-600">
                  {profile.address && (
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span>{profile.address}</span>
                    </div>
                  )}
                  {profile.phone && (
                    <div className="flex items-center gap-2 tabular-nums">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span>{profile.phone}</span>
                    </div>
                  )}
                  {profile.telegram && (
                    <div className="flex items-center gap-2">
                      <Send className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span>{profile.telegram}</span>
                    </div>
                  )}
                </div>

                <div className="mt-6 border-t border-zinc-200/80 pt-5">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Этапы записи
                  </div>
                  <ol className="mt-3 space-y-2.5 text-xs">
                    {[
                      { num: 1, label: 'Выбор услуги' },
                      { num: 2, label: 'Дата и свободное время' },
                      { num: 3, label: 'Имя и подтверждение' },
                    ].map((item) => {
                      const active = step === item.num
                      const done = step > item.num
                      return (
                        <li key={item.num} className="flex items-center gap-2.5">
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                              active
                                ? 'bg-emerald-600 text-white'
                                : done
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-zinc-200/80 text-zinc-500'
                            }`}
                          >
                            {done ? '✓' : item.num}
                          </span>
                          <span
                            className={
                              active
                                ? 'font-semibold text-zinc-900'
                                : done
                                ? 'text-zinc-700'
                                : 'text-zinc-400'
                            }
                          >
                            {item.label}
                          </span>
                        </li>
                      )
                    })}
                  </ol>
                </div>

                {selectedService && (
                  <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-4 space-y-2 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-zinc-900">
                      <Scissors className="h-3.5 w-3.5 text-emerald-600" />
                      <span>{selectedService.name}</span>
                    </div>
                    <div className="flex items-center justify-between text-zinc-500 tabular-nums">
                      <span>{formatDuration(selectedService.durationMinutes)}</span>
                      <span className="font-semibold text-zinc-900">
                        {formatPrice(selectedService.price)}
                      </span>
                    </div>
                    {selectedSlot && (
                      <div className="flex items-center gap-1.5 border-t border-zinc-100 pt-2 text-emerald-700 font-medium tabular-nums">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>
                          {formatDateShortRu(selectedDate)}, {selectedSlot}–
                          {addMinutesToTime(selectedSlot, selectedService.durationMinutes)}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="p-7 lg:col-span-8">
                {step === 1 && (
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight text-zinc-900">
                      Выберите услугу
                    </h2>
                    <p className="mt-1 text-xs text-zinc-500">
                      Свободное время рассчитывается автоматически с учетом длительности услуги
                    </p>

                    {visibleServices.length === 0 ? (
                      <div className="mt-6 rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-6 text-center text-xs text-zinc-500">
                        Мастер пока не добавил доступные услуги для онлайн-записи.
                      </div>
                    ) : (
                      <div className="mt-5 space-y-2.5">
                        {visibleServices.map((srv) => (
                          <button
                            key={srv.id}
                            type="button"
                            onClick={() => handleSelectService(srv)}
                            className="group flex w-full items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-4 text-left transition-all hover:border-emerald-600 hover:bg-emerald-50/30"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-zinc-900 group-hover:text-emerald-900">
                                {srv.name}
                              </div>
                              {srv.description && (
                                <p className="mt-1 text-xs text-zinc-500 line-clamp-2">
                                  {srv.description}
                                </p>
                              )}
                              <div className="mt-2 inline-flex items-center gap-1 text-xs text-zinc-500 tabular-nums">
                                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                                <span>{formatDuration(srv.durationMinutes)}</span>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-3">
                              <span className="text-sm font-semibold text-zinc-900 tabular-nums">
                                {formatPrice(srv.price)}
                              </span>
                              <ChevronRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-600" />
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {step === 2 && selectedService && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Сменить услугу</span>
                    </button>
                    <h2 className="text-lg font-semibold tracking-tight text-zinc-900">
                      Выберите дату и время
                    </h2>

                    <div className="mt-5 grid grid-cols-1 gap-7 md:grid-cols-12">
                      <div className="md:col-span-6">
                        <MiniCalendar
                          selectedDate={selectedDate}
                          onSelectDate={(d) => {
                            setSelectedDate(d)
                            setSelectedSlot('')
                          }}
                          weeklySchedule={weeklySchedule}
                          daysOff={daysOff}
                        />
                      </div>

                      <div className="md:col-span-6 md:border-l md:border-zinc-100 md:pl-6">
                        <div className="text-xs font-semibold text-zinc-900">
                          {formatDateLongRu(selectedDate)}
                        </div>
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          Доступные слоты ({formatDuration(selectedService.durationMinutes)})
                        </p>

                        {slotsLoading ? (
                          <div className="mt-4 py-6 text-center text-xs text-zinc-400">
                            Расчет свободного времени...
                          </div>
                        ) : !slotResult || slotResult.slots.length === 0 ? (
                          <div className="mt-4 rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-5 text-center text-xs text-zinc-500">
                            {slotResult?.unavailableReason === 'day_off'
                              ? `Выходной день (${slotResult.dayOffReason})`
                              : slotResult?.unavailableReason === 'non_working_day'
                              ? 'В этот день мастер не принимает'
                              : 'На выбранную дату свободного времени нет. Выберите другую дату в календаре.'}
                          </div>
                        ) : (
                          <div className="mt-4 grid grid-cols-3 gap-2">
                            {slotResult.slots.map((slot) => (
                              <button
                                key={slot}
                                type="button"
                                onClick={() => handleSelectSlot(slot)}
                                className={`rounded-lg border py-2.5 text-xs font-semibold tabular-nums transition-all ${
                                  selectedSlot === slot
                                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                                    : 'border-zinc-200 bg-white text-zinc-800 hover:border-emerald-600 hover:bg-emerald-50 hover:text-emerald-800'
                                }`}
                              >
                                {slot}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {step === 3 && selectedService && selectedSlot && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Изменить дату или время</span>
                    </button>
                    <h2 className="text-lg font-semibold tracking-tight text-zinc-900">
                      Подтверждение записи
                    </h2>
                    <p className="mt-1 text-xs text-zinc-500">
                      Регистрация не требуется — укажите имя и телефон, чтобы мастер знал, кого ждать
                    </p>

                    <form onSubmit={handleConfirm} className="mt-6 space-y-4 max-w-md">
                      <div>
                        <label htmlFor="client-name" className="block text-sm font-medium text-zinc-700">
                          Ваше имя
                        </label>
                        <input
                          id="client-name"
                          type="text"
                          value={clientName}
                          onChange={(e) => {
                            setClientName(e.target.value)
                            setError('')
                          }}
                          placeholder="Например, Александр Петров"
                          className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                        />
                      </div>

                      <div>
                        <label htmlFor="client-phone" className="block text-sm font-medium text-zinc-700">
                          Номер телефона
                        </label>
                        <input
                          id="client-phone"
                          type="tel"
                          value={clientPhone}
                          onChange={(e) => {
                            setClientPhone(e.target.value)
                            setError('')
                          }}
                          placeholder="+7 (999) 123-45-67"
                          className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 tabular-nums placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                        />
                      </div>

                      {error && (
                        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                          {error}
                        </p>
                      )}

                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={createBookingMutation.isPending}
                          className="w-full rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:opacity-60"
                        >
                          {createBookingMutation.isPending
                            ? 'Сохранение...'
                            : `Подтвердить запись · ${formatPrice(selectedService.price)}`}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Calendar,
  Clock,
  MapPin,
  Phone,
  Scissors,
  AlertTriangle,
  XCircle,
  ArrowRight,
  UserRound,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useCancelClientBookingMutation, useClientBooking } from '../api/hooks'
import { BrandLogo } from '../components/BrandLogo'
import { StatusBadge } from '../components/StatusBadge'
import { formatDateLongRu, formatDuration, formatPrice } from '../utils/date'

export function ClientBookingPage() {
  const { token = '' } = useParams<{ token: string }>()
  const { showToast } = useApp()
  const { data, isLoading, isError } = useClientBooking(token)
  const cancelMutation = useCancelClientBookingMutation(token, showToast)
  const [confirmCancel, setConfirmCancel] = useState(false)

  const booking = data?.booking
  const profile = data?.master

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col">
      <header className="border-b border-zinc-200/80 bg-white">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-6">
          <Link to={profile ? `/m/${profile.slug}` : '/login'}>
            <BrandLogo size="sm" />
          </Link>
          {profile && (
            <Link
              to={`/m/${profile.slug}`}
              className="text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900"
            >
              Страница мастера
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 items-start justify-center px-6 py-12">
        {isLoading ? (
          <div className="w-full rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500 shadow-xs">
            Загрузка данных записи...
          </div>
        ) : isError || !booking || !profile ? (
          <div className="w-full rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-xs">
            <h1 className="text-lg font-semibold text-zinc-900">Запись не найдена</h1>
            <p className="mt-1.5 text-sm text-zinc-500">
              Проверьте персональную ссылку или создайте новую запись на странице мастера.
            </p>
            <Link
              to="/login"
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-emerald-700"
            >
              <span>Перейти на главную</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="w-full rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-zinc-400">
                  Персональная страница записи · {booking.token}
                </p>
                <h1 className="mt-1 text-xl font-semibold tracking-tight text-zinc-900">
                  Детали вашего визита
                </h1>
              </div>
              <StatusBadge status={booking.status} />
            </div>

            {booking.status === 'cancelled' && (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-800">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div>
                  <div className="font-semibold">Запись отменена</div>
                  <p className="mt-0.5 text-rose-700/90">
                    Освободившееся время возвращено в расписание мастера и снова доступно для записи.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-6 divide-y divide-zinc-100 rounded-xl border border-zinc-200 bg-zinc-50/60">
              <div className="flex items-center justify-between px-4 py-3.5 text-sm">
                <span className="inline-flex items-center gap-2 text-zinc-500">
                  <Scissors className="h-4 w-4 text-zinc-400" />
                  Услуга
                </span>
                <span className="font-semibold text-zinc-900">{booking.serviceName}</span>
              </div>

              <div className="flex items-center justify-between px-4 py-3.5 text-sm">
                <span className="inline-flex items-center gap-2 text-zinc-500">
                  <Calendar className="h-4 w-4 text-zinc-400" />
                  Дата
                </span>
                <span className="font-medium text-zinc-900">{formatDateLongRu(booking.date)}</span>
              </div>

              <div className="flex items-center justify-between px-4 py-3.5 text-sm">
                <span className="inline-flex items-center gap-2 text-zinc-500">
                  <Clock className="h-4 w-4 text-zinc-400" />
                  Время и длительность
                </span>
                <span className="font-semibold text-zinc-900 tabular-nums">
                  {booking.startTime}–{booking.endTime} ({formatDuration(booking.durationMinutes)})
                </span>
              </div>

              <div className="flex items-center justify-between px-4 py-3.5 text-sm">
                <span className="text-zinc-500">Стоимость</span>
                <span className="font-semibold text-zinc-900 tabular-nums">
                  {formatPrice(booking.price)}
                </span>
              </div>

              <div className="flex items-center justify-between px-4 py-3.5 text-sm">
                <span className="inline-flex items-center gap-2 text-zinc-500">
                  <UserRound className="h-4 w-4 text-zinc-400" />
                  Мастер
                </span>
                <span className="font-medium text-zinc-900">{profile.name}</span>
              </div>

              {profile.address && (
                <div className="flex items-start justify-between gap-4 px-4 py-3.5 text-sm">
                  <span className="inline-flex shrink-0 items-center gap-2 text-zinc-500">
                    <MapPin className="h-4 w-4 text-zinc-400" />
                    Адрес
                  </span>
                  <span className="text-right font-medium text-zinc-800">{profile.address}</span>
                </div>
              )}

              <div className="flex items-center justify-between px-4 py-3.5 text-sm">
                <span className="inline-flex items-center gap-2 text-zinc-500">
                  <Phone className="h-4 w-4 text-zinc-400" />
                  Ваши контакты
                </span>
                <span className="font-medium text-zinc-800 tabular-nums">
                  {booking.clientName}, {booking.clientPhone}
                </span>
              </div>
            </div>

            {(booking.status === 'pending' || booking.status === 'confirmed') && (
              <div className="mt-6">
                {!confirmCancel ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-zinc-500">
                      Не сможете прийти? Отмените визит, чтобы освободить время.
                    </p>
                    <button
                      type="button"
                      onClick={() => setConfirmCancel(true)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100"
                    >
                      Отменить запись
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <div className="text-xs text-rose-900">
                        <div className="font-semibold">Подтвердите отмену визита</div>
                        <p className="mt-0.5 text-rose-700">
                          Запись на {booking.startTime} будет отменена, а выбранный слот станет
                          доступен другим клиентам.
                        </p>
                      </div>
                    </div>
                    <div className="mt-3.5 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmCancel(false)}
                        className="rounded-lg border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                      >
                        Оставить запись
                      </button>
                      <button
                        type="button"
                        disabled={cancelMutation.isPending}
                        onClick={async () => {
                          await cancelMutation.mutateAsync()
                          setConfirmCancel(false)
                        }}
                        className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        Да, отменить запись
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {(booking.status === 'cancelled' || booking.status === 'completed') && (
              <div className="mt-6 flex justify-end">
                <Link
                  to={`/m/${profile.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-emerald-700"
                >
                  <span>Записаться на другое время</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

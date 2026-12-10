import React, { useState } from 'react'
import { Plus, Clock, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import {
  useCreateServiceMutation,
  useDeleteServiceMutation,
  useServices,
  useToggleServiceVisibilityMutation,
  useUpdateServiceMutation,
} from '../api/hooks'
import type { Service } from '../types'
import { formatDuration, formatPrice } from '../utils/date'
import { Modal } from '../components/Modal'

const DURATION_PRESETS = [30, 45, 60, 75, 90, 120]

export function ServicesPage() {
  const { showToast } = useApp()
  const { data: services = [], isLoading } = useServices()
  const createMutation = useCreateServiceMutation(showToast)
  const updateMutation = useUpdateServiceMutation(showToast)
  const toggleVisibilityMutation = useToggleServiceVisibilityMutation()
  const deleteMutation = useDeleteServiceMutation(showToast)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Service | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [durationMinutes, setDurationMinutes] = useState('60')
  const [price, setPrice] = useState('2000')
  const [visible, setVisible] = useState(true)
  const [error, setError] = useState('')

  const visibleCount = services.filter((s) => s.visible).length

  const openCreateModal = () => {
    setEditing(null)
    setName('')
    setDescription('')
    setDurationMinutes('60')
    setPrice('2200')
    setVisible(true)
    setError('')
    setModalOpen(true)
  }

  const openEditModal = (srv: Service) => {
    setEditing(srv)
    setName(srv.name)
    setDescription(srv.description)
    setDurationMinutes(String(srv.durationMinutes))
    setPrice(String(srv.price))
    setVisible(srv.visible)
    setError('')
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const dur = Number(durationMinutes)
    const pr = Number(price)
    if (!name.trim()) {
      setError('Укажите название услуги')
      return
    }
    if (!Number.isFinite(dur) || dur < 15 || dur > 480) {
      setError('Длительность должна быть от 15 до 480 минут')
      return
    }
    if (!Number.isFinite(pr) || pr < 0) {
      setError('Укажите корректную стоимость услуги')
      return
    }

    const payload = {
      name: name.trim(),
      description: description.trim(),
      durationMinutes: dur,
      price: pr,
      visible,
    }

    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, data: payload })
      } else {
        await createMutation.mutateAsync(payload)
      }
      setModalOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка сохранения услуги')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Услуги</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Всего услуг: <span className="font-medium text-zinc-700 tabular-nums">{services.length}</span> ·
            Доступно на публичной странице:{' '}
            <span className="font-medium text-emerald-700 tabular-nums">{visibleCount}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          <span>Добавить услугу</span>
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {isLoading ? (
          <div className="px-6 py-14 text-center text-sm text-zinc-500">Загрузка услуг...</div>
        ) : services.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-zinc-900">Список услуг пока пуст</p>
            <p className="mt-1 text-sm text-zinc-500">
              Добавьте первую услугу с длительностью и стоимостью, чтобы клиенты могли записываться.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {services.map((srv) => (
              <div
                key={srv.id}
                className={`flex flex-col justify-between gap-4 px-6 py-4 transition-colors hover:bg-zinc-50/70 sm:flex-row sm:items-center ${
                  !srv.visible ? 'opacity-65' : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-sm font-semibold text-zinc-900">{srv.name}</h2>
                    {srv.visible ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                        Активна
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                        Скрыта от клиентов
                      </span>
                    )}
                  </div>
                  {srv.description && (
                    <p className="mt-1 text-xs text-zinc-500 leading-relaxed">{srv.description}</p>
                  )}
                  <div className="mt-2 flex items-center gap-4 text-xs text-zinc-500 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-zinc-400" />
                      {formatDuration(srv.durationMinutes)}
                      {srv.durationMinutes >= 60 ? ` (${srv.durationMinutes} мин)` : ''}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-5 sm:justify-end">
                  <div className="text-right">
                    <div className="text-base font-semibold text-zinc-900 tabular-nums">
                      {formatPrice(srv.price)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 border-l border-zinc-200 pl-4">
                    <button
                      type="button"
                      onClick={() => toggleVisibilityMutation.mutate(srv.id)}
                      title={srv.visible ? 'Скрыть от клиентов' : 'Показать клиентам'}
                      className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                    >
                      {srv.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(srv)}
                      title="Редактировать услугу"
                      className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(srv.id)}
                      title="Удалить услугу"
                      className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Редактирование услуги' : 'Новая услуга'}
        subtitle="Длительность используется при автоматическом расчете свободных слотов"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="srv-name" className="block text-sm font-medium text-zinc-700">
              Название услуги
            </label>
            <input
              id="srv-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setError('')
              }}
              placeholder="Например, Мужская стрижка и укладка"
              className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>

          <div>
            <label htmlFor="srv-desc" className="block text-sm font-medium text-zinc-700">
              Краткое описание <span className="font-normal text-zinc-400">(необязательно)</span>
            </label>
            <textarea
              id="srv-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Что входит в услугу"
              className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="srv-duration" className="block text-sm font-medium text-zinc-700">
                Длительность (мин)
              </label>
              <input
                id="srv-duration"
                type="number"
                min={15}
                max={480}
                step={5}
                value={durationMinutes}
                onChange={(e) => {
                  setDurationMinutes(e.target.value)
                  setError('')
                }}
                className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {DURATION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDurationMinutes(String(preset))}
                    className={`rounded-md border px-2 py-0.5 text-xs tabular-nums transition-colors ${
                      Number(durationMinutes) === preset
                        ? 'border-emerald-600 bg-emerald-50 font-medium text-emerald-800'
                        : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                    }`}
                  >
                    {preset}м
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="srv-price" className="block text-sm font-medium text-zinc-700">
                Стоимость (₽)
              </label>
              <input
                id="srv-price"
                type="number"
                min={0}
                step={50}
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value)
                  setError('')
                }}
                className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-1 text-sm text-zinc-700 cursor-pointer">
            <input
              type="checkbox"
              checked={visible}
              onChange={(e) => setVisible(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-300 accent-emerald-600"
            />
            <span>Отображать услугу на публичной странице записи</span>
          </label>

          {error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-zinc-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              {editing ? 'Сохранить изменения' : 'Добавить услугу'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

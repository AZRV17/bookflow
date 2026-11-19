import React, { createContext, useContext, useEffect, useState } from 'react'
import {
  createDefaultBlockedIntervals,
  createDefaultBookings,
  createDefaultDaysOff,
  DEFAULT_PROFILE,
  DEFAULT_SERVICES,
  DEFAULT_WEEKLY_SCHEDULE,
} from '../data/seed'
import type {
  BlockedInterval,
  Booking,
  DayOff,
  DaySchedule,
  MasterProfile,
  Service,
} from '../types'
import { addMinutesToTime, slugifyName } from '../utils/date'
import { calculateAvailableSlots } from '../utils/slots'

interface AppState {
  isAuthenticated: boolean
  profile: MasterProfile
  services: Service[]
  weeklySchedule: DaySchedule[]
  daysOff: DayOff[]
  blockedIntervals: BlockedInterval[]
  bookings: Booking[]
}

interface ToastMessage {
  id: number
  text: string
}

interface AppContextValue extends AppState {
  toast: ToastMessage | null
  showToast: (text: string) => void
  login: (email: string) => void
  register: (data: { email: string; name: string; specialization: string }) => MasterProfile
  logout: () => void
  updateProfile: (patch: Partial<MasterProfile>) => void
  addService: (service: Omit<Service, 'id'>) => void
  updateService: (id: string, patch: Partial<Omit<Service, 'id'>>) => void
  toggleServiceVisibility: (id: string) => void
  deleteService: (id: string) => void
  updateWeeklySchedule: (schedule: DaySchedule[]) => void
  addDayOff: (date: string, reason: string) => void
  removeDayOff: (id: string) => void
  addBlockedInterval: (interval: Omit<BlockedInterval, 'id'>) => void
  updateBlockedInterval: (id: string, patch: Partial<Omit<BlockedInterval, 'id'>>) => void
  removeBlockedInterval: (id: string) => void
  createBooking: (input: {
    serviceId: string
    date: string
    startTime: string
    clientName: string
    clientPhone: string
    createdBy: 'client' | 'master'
  }) => { booking?: Booking; error?: string }
  confirmBooking: (id: string) => void
  cancelBooking: (id: string) => void
  completeBooking: (id: string) => void
  rescheduleBooking: (id: string, newDate: string, newStartTime: string) => { ok: boolean; error?: string }
  getBookingByToken: (token: string) => Booking | undefined
  resetDemoData: () => void
}

const STORAGE_KEY = 'bookflow_prototype_state_v1'

function createInitialState(): AppState {
  return {
    isAuthenticated: true,
    profile: DEFAULT_PROFILE,
    services: DEFAULT_SERVICES,
    weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
    daysOff: createDefaultDaysOff(),
    blockedIntervals: createDefaultBlockedIntervals(),
    bookings: createDefaultBookings(),
  }
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialState()
    const parsed = JSON.parse(raw) as AppState
    if (!parsed.profile || !Array.isArray(parsed.services)) {
      return createInitialState()
    }
    return parsed
  } catch {
    return createInitialState()
  }
}

function generateId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState())
  const [toast, setToast] = useState<ToastMessage | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // ignore quota issues
    }
  }, [state])

  const showToast = (text: string) => {
    const id = Date.now()
    setToast({ id, text })
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr))
    }, 3200)
  }

  const login = (email: string) => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      profile: {
        ...prev.profile,
        email: email.trim() || prev.profile.email,
      },
    }))
    showToast('Вы вошли в личный кабинет')
  }

  const register = (data: { email: string; name: string; specialization: string }) => {
    const slug = slugifyName(data.name)
    const nextProfile: MasterProfile = {
      ...state.profile,
      id: generateId('master'),
      email: data.email.trim(),
      name: data.name.trim(),
      specialization: data.specialization.trim(),
      slug,
    }
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      profile: nextProfile,
    }))
    showToast(`Аккаунт создан. Публичная страница: /m/${slug}`)
    return nextProfile
  }

  const logout = () => {
    setState((prev) => ({ ...prev, isAuthenticated: false }))
  }

  const updateProfile = (patch: Partial<MasterProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...patch,
      },
    }))
    showToast('Данные профиля сохранены')
  }

  const addService = (service: Omit<Service, 'id'>) => {
    const created: Service = {
      ...service,
      id: generateId('srv'),
    }
    setState((prev) => ({
      ...prev,
      services: [...prev.services, created],
    }))
    showToast(`Услуга «${created.name}» добавлена`)
  }

  const updateService = (id: string, patch: Partial<Omit<Service, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }))
    showToast('Изменения услуги сохранены')
  }

  const toggleServiceVisibility = (id: string) => {
    setState((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)),
    }))
  }

  const deleteService = (id: string) => {
    setState((prev) => ({
      ...prev,
      services: prev.services.filter((s) => s.id !== id),
    }))
    showToast('Услуга удалена')
  }

  const updateWeeklySchedule = (weeklySchedule: DaySchedule[]) => {
    setState((prev) => ({ ...prev, weeklySchedule }))
    showToast('Рабочий график сохранен')
  }

  const addDayOff = (date: string, reason: string) => {
    setState((prev) => {
      if (prev.daysOff.some((d) => d.date === date)) return prev
      return {
        ...prev,
        daysOff: [...prev.daysOff, { id: generateId('off'), date, reason: reason.trim() || 'Выходной день' }].sort(
          (a, b) => a.date.localeCompare(b.date)
        ),
      }
    })
    showToast('Нерабочая дата добавлена')
  }

  const removeDayOff = (id: string) => {
    setState((prev) => ({
      ...prev,
      daysOff: prev.daysOff.filter((d) => d.id !== id),
    }))
    showToast('Нерабочая дата удалена')
  }

  const addBlockedInterval = (interval: Omit<BlockedInterval, 'id'>) => {
    setState((prev) => ({
      ...prev,
      blockedIntervals: [...prev.blockedIntervals, { ...interval, id: generateId('blk') }].sort((a, b) =>
        `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)
      ),
    }))
    showToast('Интервал заблокирован')
  }

  const updateBlockedInterval = (id: string, patch: Partial<Omit<BlockedInterval, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      blockedIntervals: prev.blockedIntervals
        .map((item) => (item.id === id ? { ...item, ...patch } : item))
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
    }))
    showToast('Ограничение обновлено')
  }

  const removeBlockedInterval = (id: string) => {
    setState((prev) => ({
      ...prev,
      blockedIntervals: prev.blockedIntervals.filter((b) => b.id !== id),
    }))
    showToast('Блокировка снята')
  }

  const createBooking: AppContextValue['createBooking'] = ({
    serviceId,
    date,
    startTime,
    clientName,
    clientPhone,
    createdBy,
  }) => {
    const service = state.services.find((s) => s.id === serviceId)
    if (!service) return { error: 'Выбранная услуга не найдена' }

    const available = calculateAvailableSlots({
      date,
      durationMinutes: service.durationMinutes,
      weeklySchedule: state.weeklySchedule,
      daysOff: state.daysOff,
      blockedIntervals: state.blockedIntervals,
      bookings: state.bookings,
      excludePast: createdBy === 'client',
    })

    if (!available.slots.includes(startTime)) {
      return { error: 'Выбранное время уже занято или недоступно' }
    }

    const booking: Booking = {
      id: generateId('b'),
      token: generateId('bk'),
      serviceId: service.id,
      serviceName: service.name,
      durationMinutes: service.durationMinutes,
      price: service.price,
      date,
      startTime,
      endTime: addMinutesToTime(startTime, service.durationMinutes),
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      status: createdBy === 'master' ? 'confirmed' : 'pending',
      createdBy,
      createdAt: new Date().toISOString(),
    }

    setState((prev) => ({
      ...prev,
      bookings: [...prev.bookings, booking],
    }))
    if (createdBy === 'master') {
      showToast(`Запись для ${booking.clientName} добавлена`)
    }
    return { booking }
  }

  const confirmBooking = (id: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === id ? { ...b, status: 'confirmed' } : b)),
    }))
    showToast('Запись подтверждена')
  }

  const cancelBooking = (id: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b)),
    }))
    showToast('Запись отменена, слот снова свободен')
  }

  const completeBooking = (id: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === id ? { ...b, status: 'completed' } : b)),
    }))
    showToast('Визит отмечен как завершенный')
  }

  const rescheduleBooking = (id: string, newDate: string, newStartTime: string) => {
    const existing = state.bookings.find((b) => b.id === id)
    if (!existing) return { ok: false, error: 'Запись не найдена' }

    const available = calculateAvailableSlots({
      date: newDate,
      durationMinutes: existing.durationMinutes,
      weeklySchedule: state.weeklySchedule,
      daysOff: state.daysOff,
      blockedIntervals: state.blockedIntervals,
      bookings: state.bookings,
      excludePast: false,
      ignoreBookingId: id,
    })

    if (!available.slots.includes(newStartTime)) {
      return { ok: false, error: 'Выбранный слот недоступен для переноса' }
    }

    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === id
          ? {
              ...b,
              date: newDate,
              startTime: newStartTime,
              endTime: addMinutesToTime(newStartTime, b.durationMinutes),
            }
          : b
      ),
    }))
    showToast('Запись перенесена на новое время')
    return { ok: true }
  }

  const getBookingByToken = (token: string) => {
    return state.bookings.find((b) => b.token === token)
  }

  const resetDemoData = () => {
    const fresh = createInitialState()
    setState(fresh)
    showToast('Демо-данные восстановлены')
  }

  return (
    <AppContext.Provider
      value={{
        ...state,
        toast,
        showToast,
        login,
        register,
        logout,
        updateProfile,
        addService,
        updateService,
        toggleServiceVisibility,
        deleteService,
        updateWeeklySchedule,
        addDayOff,
        removeDayOff,
        addBlockedInterval,
        updateBlockedInterval,
        removeBlockedInterval,
        createBooking,
        confirmBooking,
        cancelBooking,
        completeBooking,
        rescheduleBooking,
        getBookingByToken,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}

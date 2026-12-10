import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, getAuthToken } from './client'
import type { BlockedInterval, BookingStatus, DaySchedule, MasterProfile, Service } from '../types'

export const queryKeys = {
  me: ['me'] as const,
  services: ['services'] as const,
  schedule: ['schedule'] as const,
  bookings: ['bookings'] as const,
  publicMaster: (slug: string) => ['publicMaster', slug] as const,
  publicSlots: (slug: string, date: string, serviceId: string) =>
    ['publicSlots', slug, date, serviceId] as const,
  clientBooking: (token: string) => ['clientBooking', token] as const,
}

export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: api.me,
    enabled: Boolean(getAuthToken()),
    retry: false,
  })
}

export function useServices() {
  return useQuery({
    queryKey: queryKeys.services,
    queryFn: api.listServices,
    enabled: Boolean(getAuthToken()),
  })
}

export function useScheduleConfig() {
  return useQuery({
    queryKey: queryKeys.schedule,
    queryFn: api.getScheduleConfig,
    enabled: Boolean(getAuthToken()),
  })
}

export function useBookings() {
  return useQuery({
    queryKey: queryKeys.bookings,
    queryFn: () => api.listBookings(),
    enabled: Boolean(getAuthToken()),
  })
}

export function usePublicMaster(slug: string) {
  return useQuery({
    queryKey: queryKeys.publicMaster(slug),
    queryFn: () => api.getPublicMaster(slug),
    enabled: Boolean(slug),
    retry: false,
  })
}

export function usePublicSlots(slug: string, date: string, serviceId: string) {
  return useQuery({
    queryKey: queryKeys.publicSlots(slug, date, serviceId),
    queryFn: () => api.getPublicSlots(slug, date, serviceId),
    enabled: Boolean(slug && date && serviceId),
  })
}

export function useClientBooking(token: string) {
  return useQuery({
    queryKey: queryKeys.clientBooking(token),
    queryFn: () => api.getClientBooking(token),
    enabled: Boolean(token),
    retry: false,
  })
}

export function useUpdateProfileMutation(onSuccessToast?: (msg: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Omit<MasterProfile, 'id' | 'email'>) => api.updateProfile(data),
    onSuccess: (updated) => {
      qc.setQueryData(queryKeys.me, updated)
      onSuccessToast?.('Данные профиля сохранены')
    },
  })
}

export function useCreateServiceMutation(onSuccessToast?: (msg: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Omit<Service, 'id'>) => api.createService(data),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: queryKeys.services })
      onSuccessToast?.(`Услуга «${created.name}» добавлена`)
    },
  })
}

export function useUpdateServiceMutation(onSuccessToast?: (msg: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Omit<Service, 'id'> }) =>
      api.updateService(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.services })
      onSuccessToast?.('Изменения услуги сохранены')
    },
  })
}

export function useToggleServiceVisibilityMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.toggleServiceVisibility(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.services })
    },
  })
}

export function useDeleteServiceMutation(onSuccessToast?: (msg: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.deleteService(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.services })
      onSuccessToast?.('Услуга удалена')
    },
  })
}

export function useUpdateWeeklyScheduleMutation(onSuccessToast?: (msg: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (days: DaySchedule[]) => api.updateWeeklySchedule(days),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.schedule })
      onSuccessToast?.('Рабочий график сохранен')
    },
  })
}

export function useAddDayOffMutation(onSuccessToast?: (msg: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { date: string; reason: string }) => api.addDayOff(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.schedule })
      onSuccessToast?.('Нерабочая дата добавлена')
    },
  })
}

export function useRemoveDayOffMutation(onSuccessToast?: (msg: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.removeDayOff(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.schedule })
      onSuccessToast?.('Нерабочая дата удалена')
    },
  })
}

export function useAddBlockedIntervalMutation(onSuccessToast?: (msg: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Omit<BlockedInterval, 'id'>) => api.addBlockedInterval(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.schedule })
      onSuccessToast?.('Интервал заблокирован')
    },
  })
}

export function useUpdateBlockedIntervalMutation(onSuccessToast?: (msg: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Omit<BlockedInterval, 'id'> }) =>
      api.updateBlockedInterval(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.schedule })
      onSuccessToast?.('Ограничение обновлено')
    },
  })
}

export function useRemoveBlockedIntervalMutation(onSuccessToast?: (msg: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.removeBlockedInterval(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.schedule })
      onSuccessToast?.('Блокировка снята')
    },
  })
}

export function useCreateManualBookingMutation(onSuccessToast?: (msg: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createManualBooking,
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: queryKeys.bookings })
      onSuccessToast?.(`Запись для ${created.clientName} добавлена`)
    },
  })
}

export function useUpdateBookingStatusMutation(onSuccessToast?: (msg: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: BookingStatus }) =>
      api.updateBookingStatus(id, status),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.bookings })
      const msg =
        vars.status === 'confirmed'
          ? 'Запись подтверждена'
          : vars.status === 'cancelled'
          ? 'Запись отменена, слот снова свободен'
          : vars.status === 'completed'
          ? 'Визит отмечен как завершенный'
          : 'Статус обновлен'
      onSuccessToast?.(msg)
    },
  })
}

export function useRescheduleBookingMutation(onSuccessToast?: (msg: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, date, startTime }: { id: string; date: string; startTime: string }) =>
      api.rescheduleBooking(id, { date, startTime }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.bookings })
      onSuccessToast?.('Запись перенесена на новое время')
    },
  })
}

export function useCreatePublicBookingMutation(slug: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: {
      serviceId: string
      date: string
      startTime: string
      clientName: string
      clientPhone: string
    }) => api.createPublicBooking(slug, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['publicSlots', slug] })
      qc.invalidateQueries({ queryKey: queryKeys.bookings })
    },
  })
}

export function useCancelClientBookingMutation(token: string, onSuccessToast?: (msg: string) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.cancelClientBooking(token),
    onSuccess: (data) => {
      qc.setQueryData(queryKeys.clientBooking(token), data)
      qc.invalidateQueries({ queryKey: queryKeys.bookings })
      onSuccessToast?.('Запись отменена, слот снова свободен')
    },
  })
}

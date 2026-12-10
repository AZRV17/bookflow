import type {
  BlockedInterval,
  Booking,
  BookingStatus,
  DayOff,
  DaySchedule,
  MasterProfile,
  Service,
} from '../types'

const TOKEN_KEY = 'bookflow_jwt_token'

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  })

  let body: unknown = null
  const contentType = res.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    body = await res.json().catch(() => null)
  }

  if (!res.ok) {
    const errMsg =
      (body && typeof body === 'object' && 'error' in body && typeof (body as { error: unknown }).error === 'string'
        ? (body as { error: string }).error
        : null) || `Ошибка сервера (${res.status})`
    throw new ApiError(res.status, errMsg)
  }

  return body as T
}

export interface AuthResponse {
  token: string
  profile: MasterProfile
}

export interface ScheduleConfig {
  weeklySchedule: DaySchedule[]
  daysOff: DayOff[]
  blockedIntervals: BlockedInterval[]
}

export interface PublicMasterInfo {
  name: string
  specialization: string
  bio: string
  phone: string
  telegram: string
  address: string
  slug: string
}

export interface PublicMasterResponse {
  master: PublicMasterInfo
  services: Service[]
  weeklySchedule: DaySchedule[]
  daysOff: DayOff[]
}

export interface SlotsResponse {
  slots: string[]
  unavailableReason?: string
  dayOffReason?: string
}

export interface ClientBookingResponse {
  booking: Booking
  master: PublicMasterInfo
}

export const api = {
  register: (data: { email: string; password: string; name: string; specialization: string }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),

  login: (data: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),

  me: () => request<MasterProfile>('/auth/me'),

  updateProfile: (data: Omit<MasterProfile, 'id' | 'email'>) =>
    request<MasterProfile>('/profile', { method: 'PUT', body: JSON.stringify(data) }),

  listServices: () => request<Service[]>('/services'),

  createService: (data: Omit<Service, 'id'>) =>
    request<Service>('/services', { method: 'POST', body: JSON.stringify(data) }),

  updateService: (id: string, data: Omit<Service, 'id'>) =>
    request<Service>(`/services/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  toggleServiceVisibility: (id: string) =>
    request<Service>(`/services/${id}/visibility`, { method: 'PATCH' }),

  deleteService: (id: string) =>
    request<{ deleted: boolean }>(`/services/${id}`, { method: 'DELETE' }),

  getScheduleConfig: () => request<ScheduleConfig>('/schedule'),

  updateWeeklySchedule: (days: DaySchedule[]) =>
    request<DaySchedule[]>('/schedule/weekly', { method: 'PUT', body: JSON.stringify(days) }),

  addDayOff: (data: { date: string; reason: string }) =>
    request<DayOff>('/schedule/days-off', { method: 'POST', body: JSON.stringify(data) }),

  removeDayOff: (id: string) =>
    request<{ deleted: boolean }>(`/schedule/days-off/${id}`, { method: 'DELETE' }),

  addBlockedInterval: (data: Omit<BlockedInterval, 'id'>) =>
    request<BlockedInterval>('/schedule/blocked', { method: 'POST', body: JSON.stringify(data) }),

  updateBlockedInterval: (id: string, data: Omit<BlockedInterval, 'id'>) =>
    request<BlockedInterval>(`/schedule/blocked/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  removeBlockedInterval: (id: string) =>
    request<{ deleted: boolean }>(`/schedule/blocked/${id}`, { method: 'DELETE' }),

  listBookings: (from?: string, to?: string) => {
    const params = new URLSearchParams()
    if (from) params.set('from', from)
    if (to) params.set('to', to)
    const qs = params.toString()
    return request<Booking[]>(`/bookings${qs ? `?${qs}` : ''}`)
  },

  createManualBooking: (data: {
    serviceId: string
    date: string
    startTime: string
    clientName: string
    clientPhone: string
  }) => request<Booking>('/bookings', { method: 'POST', body: JSON.stringify(data) }),

  updateBookingStatus: (id: string, status: BookingStatus) =>
    request<Booking>(`/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  rescheduleBooking: (id: string, data: { date: string; startTime: string }) =>
    request<Booking>(`/bookings/${id}/reschedule`, { method: 'PATCH', body: JSON.stringify(data) }),

  getPublicMaster: (slug: string) => request<PublicMasterResponse>(`/public/masters/${slug}`),

  getPublicSlots: (slug: string, date: string, serviceId: string) => {
    const params = new URLSearchParams({ date, serviceId })
    return request<SlotsResponse>(`/public/masters/${slug}/slots?${params.toString()}`)
  },

  createPublicBooking: (
    slug: string,
    data: { serviceId: string; date: string; startTime: string; clientName: string; clientPhone: string }
  ) => request<Booking>(`/public/masters/${slug}/bookings`, { method: 'POST', body: JSON.stringify(data) }),

  getClientBooking: (token: string) => request<ClientBookingResponse>(`/public/bookings/${token}`),

  cancelClientBooking: (token: string) =>
    request<ClientBookingResponse>(`/public/bookings/${token}/cancel`, { method: 'POST' }),
}

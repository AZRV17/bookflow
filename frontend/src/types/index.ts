export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6 // 0 = Sun, 1 = Mon, ..., 6 = Sat

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed'

export interface MasterProfile {
  id: string
  email: string
  name: string
  specialization: string
  bio: string
  phone: string
  telegram: string
  address: string
  slug: string
}

export interface Service {
  id: string
  name: string
  description: string
  durationMinutes: number
  price: number
  visible: boolean
}

export interface DaySchedule {
  dayOfWeek: DayOfWeek
  isWorking: boolean
  startTime: string // "HH:MM"
  endTime: string // "HH:MM"
}

export interface DayOff {
  id: string
  date: string // "YYYY-MM-DD"
  reason: string
}

export interface BlockedInterval {
  id: string
  date: string // "YYYY-MM-DD"
  startTime: string // "HH:MM"
  endTime: string // "HH:MM"
  reason: string
}

export interface Booking {
  id: string
  token: string
  serviceId: string
  serviceName: string
  durationMinutes: number
  price: number
  date: string // "YYYY-MM-DD"
  startTime: string // "HH:MM"
  endTime: string // "HH:MM"
  clientName: string
  clientPhone: string
  status: BookingStatus
  createdBy: 'client' | 'master'
  createdAt: string
}

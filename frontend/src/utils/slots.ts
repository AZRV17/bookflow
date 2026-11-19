import type { BlockedInterval, Booking, DayOff, DaySchedule } from '../types'
import { getDayOfWeek, minutesToTime, timeToMinutes, todayDateStr } from './date'

export interface SlotCalculationParams {
  date: string
  durationMinutes: number
  weeklySchedule: DaySchedule[]
  daysOff: DayOff[]
  blockedIntervals: BlockedInterval[]
  bookings: Booking[]
  stepMinutes?: number
  excludePast?: boolean
  ignoreBookingId?: string
}

export interface SlotCalculationResult {
  slots: string[]
  unavailableReason?: 'day_off' | 'non_working_day' | 'past_date' | 'no_slots'
  dayOffReason?: string
}

function intervalsOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd
}

export function calculateAvailableSlots({
  date,
  durationMinutes,
  weeklySchedule,
  daysOff,
  blockedIntervals,
  bookings,
  stepMinutes = 30,
  excludePast = true,
  ignoreBookingId,
}: SlotCalculationParams): SlotCalculationResult {
  const today = todayDateStr()
  if (excludePast && date < today) {
    return { slots: [], unavailableReason: 'past_date' }
  }

  const dayOff = daysOff.find((d) => d.date === date)
  if (dayOff) {
    return {
      slots: [],
      unavailableReason: 'day_off',
      dayOffReason: dayOff.reason || 'Выходной день',
    }
  }

  const dow = getDayOfWeek(date)
  const daySched = weeklySchedule.find((d) => d.dayOfWeek === dow)
  if (!daySched || !daySched.isWorking) {
    return { slots: [], unavailableReason: 'non_working_day' }
  }

  const workStart = timeToMinutes(daySched.startTime)
  const workEnd = timeToMinutes(daySched.endTime)

  const busyIntervals: Array<{ start: number; end: number }> = []

  // Active and completed bookings occupy time (only cancelled frees the slot)
  for (const b of bookings) {
    if (b.date !== date) continue
    if (ignoreBookingId && b.id === ignoreBookingId) continue
    if (b.status !== 'cancelled') {
      busyIntervals.push({
        start: timeToMinutes(b.startTime),
        end: timeToMinutes(b.endTime),
      })
    }
  }

  // Blocked intervals on this date
  for (const bl of blockedIntervals) {
    if (bl.date !== date) continue
    busyIntervals.push({
      start: timeToMinutes(bl.startTime),
      end: timeToMinutes(bl.endTime),
    })
  }

  const now = new Date()
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const isToday = date === today

  const slots: string[] = []
  for (let start = workStart; start + durationMinutes <= workEnd; start += stepMinutes) {
    if (excludePast && isToday && start <= nowMinutes) {
      continue
    }
    const end = start + durationMinutes
    const conflict = busyIntervals.some((busy) => intervalsOverlap(start, end, busy.start, busy.end))
    if (!conflict) {
      slots.push(minutesToTime(start))
    }
  }

  if (slots.length === 0) {
    return { slots: [], unavailableReason: 'no_slots' }
  }

  return { slots }
}

export function isDateWorking(
  date: string,
  weeklySchedule: DaySchedule[],
  daysOff: DayOff[]
): boolean {
  if (daysOff.some((d) => d.date === date)) return false
  const dow = getDayOfWeek(date)
  const daySched = weeklySchedule.find((d) => d.dayOfWeek === dow)
  return Boolean(daySched?.isWorking)
}

export function findNearestBookableDate(
  startDate: string,
  durationMinutes: number,
  weeklySchedule: DaySchedule[],
  daysOff: DayOff[],
  blockedIntervals: BlockedInterval[],
  bookings: Booking[],
  maxLookaheadDays = 30
): string {
  const base = new Date(startDate + 'T00:00:00')
  for (let i = 0; i < maxLookaheadDays; i++) {
    const d = new Date(base)
    d.setDate(base.getDate() + i)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const dateStr = `${y}-${m}-${day}`
    const res = calculateAvailableSlots({
      date: dateStr,
      durationMinutes,
      weeklySchedule,
      daysOff,
      blockedIntervals,
      bookings,
      excludePast: true,
    })
    if (res.slots.length > 0) {
      return dateStr
    }
  }
  return startDate
}

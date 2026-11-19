import type { DayOfWeek } from '../types'

export const WEEKDAY_ORDER: DayOfWeek[] = [1, 2, 3, 4, 5, 6, 0]

export const WEEKDAY_FULL_RU: Record<DayOfWeek, string> = {
  1: 'Понедельник',
  2: 'Вторник',
  3: 'Среда',
  4: 'Четверг',
  5: 'Пятница',
  6: 'Суббота',
  0: 'Воскресенье',
}

export const WEEKDAY_SHORT_RU: Record<DayOfWeek, string> = {
  1: 'Пн',
  2: 'Вт',
  3: 'Ср',
  4: 'Чт',
  5: 'Пт',
  6: 'Сб',
  0: 'Вс',
}

const MONTHS_GENITIVE_RU = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
]

const MONTHS_NOMINATIVE_RU = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
]

export function toDateStr(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function todayDateStr(): string {
  return toDateStr(new Date())
}

export function addDays(dateStr: string, offset: number): string {
  const d = parseDateStr(dateStr)
  d.setDate(d.getDate() + offset)
  return toDateStr(d)
}

export function getDayOfWeek(dateStr: string): DayOfWeek {
  return parseDateStr(dateStr).getDay() as DayOfWeek
}

export function getWeekDates(anchorDateStr: string): string[] {
  const d = parseDateStr(anchorDateStr)
  const day = d.getDay() // 0 Sun .. 6 Sat
  const diffToMonday = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diffToMonday)
  const result: string[] = []
  for (let i = 0; i < 7; i++) {
    const cur = new Date(d)
    cur.setDate(d.getDate() + i)
    result.push(toDateStr(cur))
  }
  return result
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function addMinutesToTime(time: string, durationMinutes: number): string {
  return minutesToTime(timeToMinutes(time) + durationMinutes)
}

export function formatDateLongRu(dateStr: string): string {
  const d = parseDateStr(dateStr)
  const weekday = WEEKDAY_FULL_RU[d.getDay() as DayOfWeek]
  return `${weekday}, ${d.getDate()} ${MONTHS_GENITIVE_RU[d.getMonth()]}`
}

export function formatDateShortRu(dateStr: string): string {
  const d = parseDateStr(dateStr)
  return `${d.getDate()} ${MONTHS_GENITIVE_RU[d.getMonth()]}`
}

export function formatDateWithYearRu(dateStr: string): string {
  const d = parseDateStr(dateStr)
  return `${d.getDate()} ${MONTHS_GENITIVE_RU[d.getMonth()]} ${d.getFullYear()}`
}

export function formatMonthYearRu(year: number, monthIndex: number): string {
  return `${MONTHS_NOMINATIVE_RU[monthIndex]} ${year}`
}

export function formatWeekRangeRu(weekDates: string[]): string {
  if (weekDates.length === 0) return ''
  const start = parseDateStr(weekDates[0])
  const end = parseDateStr(weekDates[weekDates.length - 1])
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()}–${end.getDate()} ${MONTHS_GENITIVE_RU[start.getMonth()]} ${start.getFullYear()}`
  }
  return `${start.getDate()} ${MONTHS_GENITIVE_RU[start.getMonth()]} – ${end.getDate()} ${MONTHS_GENITIVE_RU[end.getMonth()]} ${end.getFullYear()}`
}

export function formatPrice(price: number): string {
  return `${price.toLocaleString('ru-RU')} ₽`
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} мин`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (m === 0) return `${h} ч`
  return `${h} ч ${m} мин`
}

export function slugifyName(name: string): string {
  const map: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
    и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
    с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
    ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  }
  const translit = name
    .toLowerCase()
    .split('')
    .map((ch) => (map[ch] !== undefined ? map[ch] : ch))
    .join('')
  return (
    translit
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'master'
  )
}

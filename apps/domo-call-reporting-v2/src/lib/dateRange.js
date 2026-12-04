export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

const MONTH_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export function startOfDay(date) {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}

export function endOfDay(date) {
  const next = new Date(date)
  next.setHours(23, 59, 59, 999)
  return next
}

export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function endOfMonth(date) {
  return endOfDay(new Date(date.getFullYear(), date.getMonth() + 1, 0))
}

/** Trailing 12 months: first of month 12 months ago through end of today. */
export function getTrailing12Range(today = new Date()) {
  const end = endOfDay(today)
  const start = startOfMonth(new Date(today.getFullYear(), today.getMonth() - 12, 1))
  return { start, end }
}

export function toMonthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/** True only for a well-formed `YYYY-MM` key (month 01-12). */
export function isMonthKey(value) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
}

export function parseMonthKey(key) {
  const [year, month] = key.split('-').map(Number)
  return new Date(year, month - 1, 1)
}

export function formatMonthKey(key) {
  const date = parseMonthKey(key)
  return `${MONTH_LONG[date.getMonth()]} ${date.getFullYear()}`
}

export function formatMonthAxis(key) {
  const date = parseMonthKey(key)
  return `${MONTH_SHORT[date.getMonth()]} ${String(date.getFullYear()).slice(2)}`
}

export function formatDayInput(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function parseDayInput(value) {
  if (!value) return null
  const [y, m, d] = value.split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

/**
 * Resolve month selectors to an inclusive datetime window.
 * From = 1st of from-month; To = today if to-month is current month, else last day of to-month.
 */
export function resolveMonthRange(fromMonthKey, toMonthKey, today = new Date()) {
  const from = startOfMonth(parseMonthKey(fromMonthKey))
  const toMonthStart = startOfMonth(parseMonthKey(toMonthKey))
  const currentMonthStart = startOfMonth(today)

  let to
  if (toMonthStart.getTime() === currentMonthStart.getTime()) {
    to = endOfDay(today)
  } else {
    to = endOfMonth(toMonthStart)
  }

  if (from > to) {
    return { start: startOfMonth(toMonthStart), end: endOfMonth(from) }
  }

  return { start: from, end: to }
}

export function resolveDayRange(fromDay, toDay) {
  let start = startOfDay(fromDay)
  let end = endOfDay(toDay)
  if (start > end) {
    start = startOfDay(toDay)
    end = endOfDay(fromDay)
  }
  return { start, end }
}

export function filterByRange(rows, start, end) {
  return rows.filter((row) => {
    if (!row.callDatetime) return false
    const time = row.callDatetime.getTime()
    return time >= start.getTime() && time <= end.getTime()
  })
}

export function monthsBetween(start, end) {
  const keys = []
  let cursor = startOfMonth(start)
  const last = startOfMonth(end)
  while (cursor <= last) {
    keys.push(toMonthKey(cursor))
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
  }
  return keys
}

export function formatCallDateTime(date) {
  if (!date) return { date: '', time: '' }
  const month = MONTH_SHORT[date.getMonth()]
  const day = date.getDate()
  const year = date.getFullYear()
  const hours24 = date.getHours()
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const ampm = hours24 >= 12 ? 'PM' : 'AM'
  let hours12 = hours24 % 12
  if (hours12 === 0) hours12 = 12
  return {
    date: `${month} ${day}, ${year}`,
    time: `${hours12}:${minutes} ${ampm}`,
  }
}

export function formatTalkTime(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

export function formatRangeLabel(start, end) {
  const startLabel = `${MONTH_LONG[start.getMonth()]} ${start.getFullYear()}`
  const endLabel = `${MONTH_LONG[end.getMonth()]} ${end.getFullYear()}`
  return `${startLabel} – ${endLabel}`
}

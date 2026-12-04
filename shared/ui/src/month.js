// Month-key helpers. A month key is a `YYYY-MM` string; it sorts and compares lexicographically.

export const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

export const MONTH_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/** True only for a well-formed `YYYY-MM` key (month 01-12). */
export function isMonthKey(value) {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
}

/** First day of the month as a local Date. */
export function parseMonthKey(key) {
  const [year, month] = key.split('-').map(Number)
  return new Date(year, month - 1, 1)
}

/** `2025-12` -> `December 2025`. */
export function formatMonthKey(key) {
  const date = parseMonthKey(key)
  return `${MONTH_LONG[date.getMonth()]} ${date.getFullYear()}`
}

function toIndex(key) {
  const [year, month] = key.split('-').map(Number)
  return year * 12 + month - 1
}

function fromIndex(index) {
  const year = String(Math.floor(index / 12)).padStart(4, '0')
  return `${year}-${String((index % 12) + 1).padStart(2, '0')}`
}

/** Move `delta` months from `key`, clamped to the inclusive `min`..`max` range. */
export function shiftMonthKey(key, delta, min, max) {
  const next = Math.min(Math.max(toIndex(key) + delta, toIndex(min)), toIndex(max))
  return fromIndex(next)
}

import { categoryStyle } from './categoryColors'
import { formatMonthAxis, formatTalkTime, monthsBetween, toMonthKey } from './dateRange'

export const QUALIFIED_CATEGORIES = new Set([
  'Sales Lead',
  'Super Lead',
  'Service Call',
])
export const UNANSWERED_STATUSES = new Set([
  'no answer',
  'hangup',
  'failed',
  'canceled',
  'busy',
])

/** Legend display order only (stack order stays by descending count). */
const LEGEND_ORDER = [
  'Super Lead',
  'Sales Lead',
  'Service Call',
  'Sales Followup',
  'Dealer Trade',
  'General Inquiry',
  'Unanswered Call',
  'Abandoned Call',
  'Unknown',
  '(not set)',
  'Wrong Number',
  'Spam Call',
]

function legendSortIndex(name) {
  const index = LEGEND_ORDER.indexOf(name)
  return index === -1 ? LEGEND_ORDER.length : index
}

export function isAnswered(row) {
  return !UNANSWERED_STATUSES.has(String(row.callStatus || '').toLowerCase())
}

export function isQualifiedLead(row) {
  return QUALIFIED_CATEGORIES.has(row.callCategory)
}

export function computeKpis(rows) {
  const total = rows.length
  const qualified = rows.filter(isQualifiedLead).length
  const answered = rows.filter(isAnswered)
  const unanswered = total - answered.length
  const talkSum = answered.reduce((sum, row) => sum + (row.talkTimeSeconds || 0), 0)
  const avgTalk = answered.length ? talkSum / answered.length : 0

  return {
    totalCalls: total,
    qualifiedLeads: qualified,
    qualifiedPct: total ? Math.round((qualified / total) * 100) : 0,
    answerRate: total ? Math.round((answered.length / total) * 100) : 0,
    unansweredCount: unanswered,
    avgTalkTime: formatTalkTime(avgTalk),
  }
}

export function buildStackedVolume(rows, start, end) {
  const monthKeys = monthsBetween(start, end)
  const categoryTotals = new Map()
  const byMonth = new Map(monthKeys.map((key) => [key, { month: key, label: formatMonthAxis(key), total: 0 }]))

  for (const row of rows) {
    if (!row.callDatetime) continue
    const key = toMonthKey(row.callDatetime)
    const bucket = byMonth.get(key)
    if (!bucket) continue

    const category = row.callCategory || '(not set)'
    bucket[category] = (bucket[category] || 0) + 1
    bucket.total += 1
    categoryTotals.set(category, (categoryTotals.get(category) || 0) + 1)
  }

  const series = [...categoryTotals.entries()]
    .sort(
      (a, b) =>
        b[1] - a[1] ||
        legendSortIndex(a[0]) - legendSortIndex(b[0]) ||
        a[0].localeCompare(b[0]),
    )
    .map(([name, count]) => ({
      name,
      count,
      color: categoryStyle(name).dot,
    }))

  const legendSeries = [...series].sort((a, b) => {
    const orderDiff = legendSortIndex(a.name) - legendSortIndex(b.name)
    if (orderDiff !== 0) return orderDiff
    return a.name.localeCompare(b.name)
  })

  const data = monthKeys.map((key) => {
    const bucket = byMonth.get(key)
    const point = { ...bucket }
    for (const item of series) {
      if (point[item.name] == null) point[item.name] = 0
    }
    point.total = series.reduce((sum, item) => sum + (point[item.name] || 0), 0)
    return point
  })

  return { data, series, legendSeries }
}


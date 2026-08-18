import domo from 'ryuu.js'
import { formatMonthAxis, formatTalkTime, monthsBetween, toMonthKey } from './dateRange'
import { categoryStyle } from './categoryColors'
import { QUALIFIED_CATEGORIES, UNANSWERED_STATUSES } from './metrics'
import { normalizeDomoRows, pickField } from './normalizeDomoRows'
import {
  col,
  fieldCandidates,
  sqlCol,
  v1Col,
  v1Fields,
} from './columns'

const DATASET_ALIAS = 'calls'
const LOG_LIMIT = 1000

function formatFilterValue(value) {
  if (value == null) return "''"
  const text = String(value).replace(/'/g, "''")
  return `'${text}'`
}

function formatDateTimeFilter(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  const ss = String(date.getSeconds()).padStart(2, '0')
  return `'${y}-${m}-${d} ${hh}:${mm}:${ss}'`
}

function dealerDateFilters(scope, start, end, { forSql = false } = {}) {
  const name = (logical) => (forSql ? sqlCol(logical) : v1Col(logical))

  let dealerClause = null
  if (scope?.dealerCode) {
    dealerClause = `${name('dealer_code')} = ${formatFilterValue(scope.dealerCode)}`
  } else if (scope?.dealerName) {
    dealerClause = `${name('dealer_name')} = ${formatFilterValue(scope.dealerName)}`
  }

  if (!dealerClause) {
    throw new Error('Dealer scope requires dealer_code or dealer_name')
  }

  return [
    dealerClause,
    `${name('call_datetime')} >= ${formatDateTimeFilter(start)}`,
    `${name('call_datetime')} <= ${formatDateTimeFilter(end)}`,
  ]
}

/** Manual picks must bypass Domo page filters (they can stick after All Dealers). */
function shouldBypassPageFilters(scope) {
  return scope?.source === 'manual'
}

function dealerSqlWhere(scope, start, end) {
  return dealerDateFilters(scope, start, end, { forSql: true }).join(' AND ')
}

async function sqlRows(sql) {
  let response
  if (typeof domo?.data?.sql === 'function') {
    response = await domo.data.sql(DATASET_ALIAS, sql)
  } else {
    response = await domo.post(`/sql/v1/${DATASET_ALIAS}`, sql, {
      contentType: 'text/plain',
      format: 'array-of-objects',
    })
  }
  return normalizeDomoRows(response)
}

function buildQuery(parts) {
  return `/data/v1/${DATASET_ALIAS}?${parts.filter(Boolean).join('&')}`
}

async function queryRows(parts) {
  const response = await domo.get(buildQuery(parts), {
    format: 'array-of-objects',
  })
  return normalizeDomoRows(response)
}

function parseCount(row, dimensionKeys = []) {
  const skip = new Set(dimensionKeys.map((key) => key.toLowerCase()))

  const preferred = pickField(row, [
    ...fieldCandidates('ctm_id'),
    'count',
    'COUNT',
    '_count',
  ])
  if (preferred != null && preferred !== '') {
    const n = Number(preferred)
    if (Number.isFinite(n)) return n
  }

  for (const [key, value] of Object.entries(row)) {
    if (skip.has(key.toLowerCase())) continue
    if (/category|dealer|status|name|phone|summary|city|state/i.test(key)) {
      continue
    }
    if (/count/i.test(key) && value != null && value !== '') {
      const n = Number(value)
      if (Number.isFinite(n)) return n
    }
  }

  for (const [key, value] of Object.entries(row)) {
    if (skip.has(key.toLowerCase())) continue
    if (value == null || value === '') continue
    if (typeof value === 'string' && /[a-zA-Z]/.test(value)) continue
    const n = Number(value)
    if (Number.isFinite(n)) return n
  }

  return 0
}

function parseAvg(row) {
  const value = pickField(row, [
    ...fieldCandidates('talk_time'),
    'avg',
    'AVG',
    '_avg',
  ])
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function parseTalkSeconds(value) {
  if (value == null || value === '') return 0
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const text = String(value).trim()
  if (/^\d+(\.\d+)?$/.test(text)) return Number(text)
  const parts = text.split(':').map(Number)
  if (parts.length === 2 && parts.every((n) => Number.isFinite(n))) {
    return parts[0] * 60 + parts[1]
  }
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2]
  }
  return 0
}

function formatPhone(value) {
  if (!value) return ''
  const digits = String(value).replace(/\D/g, '')
  if (digits.length === 11 && digits.startsWith('1')) {
    return `(${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
  }
  return String(value)
}

function parseCallDatetime(value) {
  if (!value) return null
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

/** Month key (`YYYY-MM`) from Domo dategrain, year_month, or raw dates. */
function monthKeyFromValue(value) {
  if (value == null || value === '') return null

  if (typeof value === 'number' && Number.isFinite(value)) {
    const asInt = Math.trunc(value)
    // Dataset year_month values look like 202607
    if (asInt >= 190001 && asInt <= 210012) {
      const text = String(asInt)
      if (text.length === 6) {
        return `${text.slice(0, 4)}-${text.slice(4, 6)}`
      }
    }
    const fromEpoch = new Date(value)
    if (!Number.isNaN(fromEpoch.getTime())) return toMonthKey(fromEpoch)
  }

  const text = String(value).trim()
  if (/^\d{6}$/.test(text)) {
    return `${text.slice(0, 4)}-${text.slice(4, 6)}`
  }
  if (/^\d{4}-\d{2}/.test(text)) {
    return text.slice(0, 7)
  }

  const d = parseCallDatetime(text)
  return d ? toMonthKey(d) : null
}

function pickMonthKey(row) {
  const direct = pickField(row, [
    ...fieldCandidates('year_month'),
    ...fieldCandidates('call_datetime'),
    'Call Datetime',
    'CALL_DATETIME',
  ])
  const fromDirect = monthKeyFromValue(direct)
  if (fromDirect) return fromDirect

  for (const [key, value] of Object.entries(row)) {
    if (/category|count|ctm|status|dealer|talk|avg/i.test(key)) continue
    const fromValue = monthKeyFromValue(value)
    if (fromValue) return fromValue
  }

  return null
}

/**
 * Distinct dealers for the dropdown.
 * Prefer SQL (ignores page filters) so the picker has the full catalog when
 * the user clears to All Dealers. Fall back to /data/v1 if SQL is unavailable.
 */
export async function fetchDealers() {
  return fetchDealerCatalog()
}

/**
 * Dealers visible under Domo's currently applied page/embed filters (/data/v1).
 * Used by external embeds as a fallback lock when pfilters never arrive as events.
 */
export async function fetchPageScopedDealers() {
  try {
    const rows = await queryRows([
      `fields=${v1Fields('dealer_code', 'dealer_name')}`,
      `groupby=${v1Fields('dealer_code', 'dealer_name')}`,
      'limit=10000',
    ])
    return mapDealerRows(rows)
  } catch (err) {
    console.warn('[callsApi] page-scoped dealer lookup failed', err)
    return []
  }
}

function mapDealerRows(rows) {
  const dealers = rows
    .map((row) => {
      const code = String(
        pickField(row, fieldCandidates('dealer_code')) ?? '',
      ).trim()
      const name = String(
        pickField(row, fieldCandidates('dealer_name')) ?? '',
      ).trim()
      return { code, name }
    })
    .filter((dealer) => dealer.name || dealer.code)

  dealers.sort((a, b) =>
    (a.name || a.code).localeCompare(b.name || b.code, undefined, {
      sensitivity: 'base',
    }),
  )

  return dealers
}

async function fetchDealerCatalog() {
  try {
    const sql = `SELECT ${sqlCol('dealer_code')}, ${sqlCol('dealer_name')} FROM ${DATASET_ALIAS} GROUP BY ${sqlCol('dealer_code')}, ${sqlCol('dealer_name')}`
    let response
    if (typeof domo?.data?.sql === 'function') {
      response = await domo.data.sql(DATASET_ALIAS, sql)
    } else {
      response = await domo.post(`/sql/v1/${DATASET_ALIAS}`, sql, {
        contentType: 'text/plain',
        format: 'array-of-objects',
      })
    }
    const dealers = mapDealerRows(normalizeDomoRows(response))
    if (dealers.length) return dealers
  } catch (err) {
    console.warn(
      '[callsApi] SQL dealer catalog failed; falling back to /data/v1',
      err,
    )
  }

  const rows = await queryRows([
    `fields=${v1Fields('dealer_code', 'dealer_name')}`,
    `groupby=${v1Fields('dealer_code', 'dealer_name')}`,
    'limit=10000',
  ])
  return mapDealerRows(rows)
}

/**
 * Dataset-wide earliest/latest month keys (`YYYY-MM`) for the month pickers.
 */
export async function fetchMonthBounds() {
  let rows = []
  try {
    rows = await queryRows([
      `fields=${v1Col('year_month')}`,
      `min=${v1Col('year_month')}`,
      `max=${v1Col('year_month')}`,
      'limit=1',
    ])
  } catch {
    rows = []
  }

  if (rows.length) {
    const row = rows[0]
    const minKey = monthKeyFromValue(
      pickField(row, ['min', 'MIN', ...fieldCandidates('year_month')]),
    )
    const maxKey = monthKeyFromValue(
      pickField(row, ['max', 'MAX', ...fieldCandidates('year_month')]),
    )
    // When min+max land on the same field name, fall through to groupby.
    if (minKey && maxKey && minKey !== maxKey) {
      return { minKey, maxKey }
    }
    if (minKey && maxKey && Object.keys(row).length >= 2) {
      const values = Object.values(row)
        .map((value) => monthKeyFromValue(value))
        .filter(Boolean)
        .sort()
      if (values.length) {
        return { minKey: values[0], maxKey: values[values.length - 1] }
      }
    }
  }

  rows = await queryRows([
    `fields=${v1Col('year_month')}`,
    `groupby=${v1Col('year_month')}`,
    'limit=10000',
  ])

  const keys = rows
    .map((row) =>
      monthKeyFromValue(pickField(row, fieldCandidates('year_month'))),
    )
    .filter(Boolean)
    .sort()

  if (!keys.length) return null
  return { minKey: keys[0], maxKey: keys[keys.length - 1] }
}

/**
 * KPI inputs from aggregated category + status counts (dealer + month range).
 */
export async function fetchKpiAggregates(scope, start, end) {
  if (shouldBypassPageFilters(scope)) {
    const where = dealerSqlWhere(scope, start, end)
    const [categoryRows, statusRows] = await Promise.all([
      sqlRows(
        `SELECT ${sqlCol('call_category')}, COUNT(${sqlCol('ctm_id')}) AS ctm_id FROM ${DATASET_ALIAS} WHERE ${where} GROUP BY ${sqlCol('call_category')}`,
      ),
      sqlRows(
        `SELECT ${sqlCol('call_status')}, COUNT(${sqlCol('ctm_id')}) AS ctm_id, AVG(${sqlCol('talk_time')}) AS talk_time FROM ${DATASET_ALIAS} WHERE ${where} GROUP BY ${sqlCol('call_status')}`,
      ),
    ])
    return aggregatesFromRows(categoryRows, statusRows)
  }

  const filters = dealerDateFilters(scope, start, end).join(',')

  const [categoryRows, statusRows] = await Promise.all([
    queryRows([
      `fields=${v1Col('call_category')}`,
      `count='${v1Col('ctm_id')}'`,
      `groupby=${v1Col('call_category')}`,
      `filter=${filters}`,
      'limit=500',
    ]),
    queryRows([
      `fields=${v1Col('call_status')}`,
      `count='${v1Col('ctm_id')}'`,
      `avg=${v1Col('talk_time')}`,
      `groupby=${v1Col('call_status')}`,
      `filter=${filters}`,
      'limit=500',
    ]),
  ])

  return aggregatesFromRows(categoryRows, statusRows)
}

function aggregatesFromRows(categoryRows, statusRows) {
  const byCategory = new Map()
  for (const row of categoryRows) {
    const category = String(
      pickField(row, fieldCandidates('call_category')) ?? '(not set)',
    )
    byCategory.set(
      category,
      (byCategory.get(category) || 0) +
        parseCount(row, ['call_category', col('call_category')]),
    )
  }

  const byStatus = []
  for (const row of statusRows) {
    byStatus.push({
      status: String(pickField(row, fieldCandidates('call_status')) ?? ''),
      count: parseCount(row, ['call_status', col('call_status')]),
      avgTalk: parseAvg(row),
    })
  }

  return { byCategory, byStatus }
}

export function computeKpisFromAggregates({ byCategory, byStatus }) {
  let total = 0
  let qualified = 0
  for (const [category, count] of byCategory.entries()) {
    total += count
    if (QUALIFIED_CATEGORIES.has(category)) qualified += count
  }

  let unanswered = 0
  let answeredCount = 0
  let talkWeighted = 0
  for (const item of byStatus) {
    const isUnanswered = UNANSWERED_STATUSES.has(item.status.toLowerCase())
    if (isUnanswered) {
      unanswered += item.count
    } else {
      answeredCount += item.count
      talkWeighted += item.avgTalk * item.count
    }
  }

  // Prefer category total when status query is empty / mismatched.
  if (total === 0) {
    total = byStatus.reduce((sum, item) => sum + item.count, 0)
  }

  const avgTalk = answeredCount ? talkWeighted / answeredCount : 0

  return {
    totalCalls: total,
    qualifiedLeads: qualified,
    qualifiedPct: total ? Math.round((qualified / total) * 100) : 0,
    answerRate: total ? Math.round(((total - unanswered) / total) * 100) : 0,
    unansweredCount: unanswered,
    avgTalkTime: formatTalkTime(avgTalk),
  }
}

/**
 * Stacked monthly volume by call_category for one dealer.
 * Prefer year_month groupby (dataset column) over dategrain — Domo often
 * renames dategrain fields in a way that breaks month-key parsing.
 */
export async function fetchStackedVolume(scope, start, end) {
  const monthKeys = monthsBetween(start, end)

  if (shouldBypassPageFilters(scope)) {
    const where = dealerSqlWhere(scope, start, end)
    const fromYearMonth = await sqlRows(
      `SELECT ${sqlCol('year_month')}, ${sqlCol('call_category')}, COUNT(${sqlCol('ctm_id')}) AS ctm_id FROM ${DATASET_ALIAS} WHERE ${where} GROUP BY ${sqlCol('year_month')}, ${sqlCol('call_category')}`,
    )
    return rowsToStackedChart(fromYearMonth, monthKeys)
  }

  const filters = dealerDateFilters(scope, start, end).join(',')

  const fromYearMonth = await queryRows([
    `fields=${v1Fields('year_month', 'call_category')}`,
    `count='${v1Col('ctm_id')}'`,
    `groupby=${v1Fields('year_month', 'call_category')}`,
    `filter=${filters}`,
    'limit=2000',
  ])

  let chart = rowsToStackedChart(fromYearMonth, monthKeys)
  if (chart.series.length > 0) return chart

  const fromDateGrain = await queryRows([
    `fields=${v1Fields('call_datetime', 'call_category')}`,
    `dategrain='${v1Col('call_datetime')}' by month`,
    `count='${v1Col('ctm_id')}'`,
    `groupby=${v1Col('call_category')}`,
    `filter=${filters}`,
    'limit=2000',
  ])

  return rowsToStackedChart(fromDateGrain, monthKeys)
}

function rowsToStackedChart(rows, monthKeys) {
  const categoryTotals = new Map()
  const byMonth = new Map(
    monthKeys.map((key) => [
      key,
      { month: key, label: formatMonthAxis(key), total: 0 },
    ]),
  )

  for (const row of rows) {
    const monthKey = pickMonthKey(row)
    if (!monthKey) continue
    const bucket = byMonth.get(monthKey)
    if (!bucket) continue

    const category =
      String(pickField(row, fieldCandidates('call_category')) ?? '').trim() ||
      '(not set)'
    const count = parseCount(row, [
      'year_month',
      col('year_month'),
      'call_datetime',
      col('call_datetime'),
      'call_category',
      col('call_category'),
    ])
    if (!count) continue
    bucket[category] = (bucket[category] || 0) + count
    bucket.total += count
    categoryTotals.set(category, (categoryTotals.get(category) || 0) + count)
  }

  return buildChartFromBuckets(byMonth, monthKeys, categoryTotals)
}

/** Legend display order (matches call-reporting). */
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

function buildChartFromBuckets(byMonth, monthKeys, categoryTotals) {
  // First series renders at the bottom of the stack.
  // Primary: count descending (most calls at bottom).
  // Secondary: same as legend (better → worse) so among ties, better quality
  // sits lower and worse quality (e.g. Abandoned) sits at the top.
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

/**
 * Raw call log rows for dealer + day range (hard capped).
 */
export async function fetchCallLog(scope, start, end) {
  const logicalFields = [
    'ctm_id',
    'call_datetime',
    'contact_name',
    'contact_phone',
    'contact_city',
    'contact_state',
    'talk_time',
    'summary',
    'call_status',
    'call_category',
  ]

  let rows
  if (shouldBypassPageFilters(scope)) {
    const where = dealerSqlWhere(scope, start, end)
    const selectList = logicalFields.map(sqlCol).join(', ')
    rows = await sqlRows(
      `SELECT ${selectList} FROM ${DATASET_ALIAS} WHERE ${where} ORDER BY ${sqlCol('call_datetime')} DESC LIMIT ${LOG_LIMIT}`,
    )
  } else {
    const filters = dealerDateFilters(scope, start, end).join(',')
    rows = await queryRows([
      `fields=${v1Fields(...logicalFields)}`,
      `filter=${filters}`,
      `orderby=${v1Col('call_datetime')} descending`,
      `limit=${LOG_LIMIT}`,
    ])
  }

  return rows.map((row, index) => {
    const id = String(
      pickField(row, fieldCandidates('ctm_id')) ?? `row-${index}`,
    )
    return {
      id,
      callDatetime: parseCallDatetime(
        pickField(row, fieldCandidates('call_datetime')),
      ),
      contactName: String(
        pickField(row, fieldCandidates('contact_name')) ?? '',
      ),
      contactPhone: formatPhone(
        pickField(row, fieldCandidates('contact_phone')),
      ),
      contactCity: String(
        pickField(row, fieldCandidates('contact_city')) ?? '',
      ),
      contactState: String(
        pickField(row, fieldCandidates('contact_state')) ?? '',
      ),
      talkTimeSeconds: parseTalkSeconds(
        pickField(row, fieldCandidates('talk_time')),
      ),
      summary: String(pickField(row, fieldCandidates('summary')) ?? ''),
      callStatus: String(
        pickField(row, fieldCandidates('call_status')) ?? '',
      ),
      callCategory:
        String(pickField(row, fieldCandidates('call_category')) ?? '').trim() ||
        '(not set)',
    }
  })
}

export const EMPTY_KPIS = {
  totalCalls: 0,
  qualifiedLeads: 0,
  qualifiedPct: 0,
  answerRate: 0,
  unansweredCount: 0,
  avgTalkTime: '0:00',
}

export const EMPTY_CHART = {
  data: [],
  series: [],
  legendSeries: [],
}

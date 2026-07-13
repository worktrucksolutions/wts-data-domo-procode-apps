import domo from 'ryuu.js'

const NAME_COLUMNS = new Set(['dealer_name', 'dealer name'])
const CODE_COLUMNS = new Set(['dealer_code', 'dealer code'])
const SINGLE_VALUE_OPS = new Set([
  'IN',
  'EQUALS',
  'EQUAL',
  'EQ',
  '=',
  '==',
])

function normalizeColumn(column) {
  return String(column ?? '')
    .trim()
    .toLowerCase()
    .replace(/_/g, ' ')
}

function collectValues(filter) {
  const raw = filter?.values
  if (!Array.isArray(raw)) return []
  return raw
    .map((value) => String(value ?? '').trim())
    .filter((value) => value !== '')
}

/**
 * Pull dealer_name (page) and dealer_code (embed) values from host filters.
 */
export function extractDealerFilter(filters) {
  const names = []
  const codes = []

  for (const filter of filters ?? []) {
    const column = normalizeColumn(filter.column ?? filter.columnName)
    const operator = String(filter.operator ?? filter.operand ?? 'IN')
      .trim()
      .toUpperCase()
    if (!SINGLE_VALUE_OPS.has(operator)) continue

    const values = collectValues(filter)
    if (!values.length) continue

    if (NAME_COLUMNS.has(column)) {
      names.push(...values)
    } else if (CODE_COLUMNS.has(column)) {
      codes.push(...values)
    }
  }

  return {
    names: [...new Set(names)],
    codes: [...new Set(codes)],
  }
}

/**
 * Resolve a single-dealer scope for auto-load / locked UI.
 * Precedence: single dealer_code → single dealer_name → single visible dealer
 * (only when host has no dealer filter and dealer list is settled).
 */
export function resolveDealerScope({
  names = [],
  codes = [],
  dealers = [],
  dealersLoading = false,
}) {
  if (codes.length === 1) {
    const code = codes[0]
    const match = dealers.find(
      (d) => String(d.code || '').toLowerCase() === code.toLowerCase(),
    )
    return {
      dealerCode: code,
      dealerName: match?.name ?? null,
      locked: true,
      source: 'embed',
    }
  }

  if (names.length === 1) {
    const name = names[0]
    const match = dealers.find(
      (d) => d.name.toLowerCase() === name.toLowerCase(),
    )
    return {
      dealerCode: match?.code ?? null,
      dealerName: name,
      locked: true,
      source: 'page',
    }
  }

  // Multi host values: no auto scope (user must pick from scoped dropdown).
  if (codes.length > 1 || names.length > 1) {
    return null
  }

  // Avoid sticking on a stale single dealer while a refresh is in flight.
  if (dealersLoading) return null

  if (dealers.length === 1) {
    return {
      dealerCode: dealers[0].code || null,
      dealerName: dealers[0].name || null,
      locked: false,
      source: 'single',
    }
  }

  return null
}

export function scopeKey(scope) {
  if (!scope) return ''
  if (scope.dealerCode) return `code:${scope.dealerCode}`
  if (scope.dealerName) return `name:${scope.dealerName}`
  return ''
}

export function displayDealerName(scope, dealers = []) {
  if (!scope) return ''
  if (scope.dealerName) return scope.dealerName
  if (scope.dealerCode) {
    const match = dealers.find(
      (d) =>
        String(d.code || '').toLowerCase() ===
        String(scope.dealerCode).toLowerCase(),
    )
    return match?.name || scope.dealerCode
  }
  return ''
}

export function lockHint(source) {
  if (source === 'page') return 'Set by page filter'
  if (source === 'embed') return 'Set by embed filter'
  return ''
}

export function subscribeHostFilters(onChange) {
  if (typeof domo?.onFiltersUpdated !== 'function') {
    onChange([])
    return () => {}
  }
  return domo.onFiltersUpdated((filters) => {
    onChange(Array.isArray(filters) ? filters : [])
  })
}

export function subscribeCallsDataUpdated(onChange) {
  if (typeof domo?.onDataUpdated !== 'function') {
    return () => {}
  }
  return domo.onDataUpdated((alias) => {
    if (alias === 'calls' || alias == null) onChange(alias)
  })
}

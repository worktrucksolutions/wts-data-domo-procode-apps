import domo from 'ryuu.js'

// Normalized (lower + _→space) host filter column names — snake or Title Case.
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
  const raw = filter?.values ?? filter?.value
  if (raw == null) return []
  const list = Array.isArray(raw) ? raw : [raw]
  return list
    .map((value) => String(value ?? '').trim())
    .filter((value) => value !== '')
}

function filterColumnName(filter) {
  return normalizeColumn(
    filter?.column ??
      filter?.columnName ??
      filter?.key ??
      filter?.field ??
      filter?.name,
  )
}

/**
 * Pull dealer_name (page) and dealer_code (embed/programmatic) values from
 * host filter payloads. Accepts Domo page-filter and embed/pfilter shapes.
 */
export function extractDealerFilter(filters) {
  const names = []
  const codes = []

  for (const filter of filters ?? []) {
    const column = filterColumnName(filter)
    const operator = String(filter.operator ?? filter.operand ?? 'IN')
      .trim()
      .toUpperCase()
    if (operator && !SINGLE_VALUE_OPS.has(operator)) continue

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

function parseFilterList(raw) {
  if (!raw) return []
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
  if (Array.isArray(parsed)) return parsed
  if (Array.isArray(parsed?.filters)) return parsed.filters
  if (Array.isArray(parsed?.pfilters)) return parsed.pfilters
  return []
}

/**
 * Read filters from embed URL query/hash (`pfilters` or `filters`).
 * Private embeds often put dealer_code here; Domo page apps usually do not.
 */
export function readUrlDealerFilters() {
  try {
    const candidates = [
      window.location.search,
      window.location.hash.includes('?')
        ? window.location.hash.slice(window.location.hash.indexOf('?'))
        : '',
    ]

    for (const candidate of candidates) {
      if (!candidate) continue
      const params = new URLSearchParams(
        candidate.startsWith('?') ? candidate : `?${candidate}`,
      )
      const raw = params.get('pfilters') || params.get('filters')
      if (!raw) continue
      const decoded = decodeURIComponent(raw)
      const list = parseFilterList(decoded)
      const extracted = extractDealerFilter(list)
      if (extracted.names.length || extracted.codes.length) return extracted
    }
  } catch {
    // ignore
  }
  return { names: [], codes: [] }
}

/**
 * True when the card is hosted by a cross-origin parent (CBI / private embed).
 * Domo dashboard cards also run in an iframe, but that parent is same-origin.
 */
export function isExternalEmbed() {
  try {
    if (window.self === window.top) return false
    try {
      // Same-origin parents (native Domo pages) allow this access.
      void window.top.location.href
      return false
    } catch {
      // Cross-origin parent throws — treat as external embed.
      return true
    }
  } catch {
    return true
  }
}

function filtersEqual(a, b) {
  const an = [...(a?.names ?? [])].sort()
  const bn = [...(b?.names ?? [])].sort()
  const ac = [...(a?.codes ?? [])].sort()
  const bc = [...(b?.codes ?? [])].sort()
  return (
    an.length === bn.length &&
    ac.length === bc.length &&
    an.every((value, index) => value === bn[index]) &&
    ac.every((value, index) => value === bc[index])
  )
}

/**
 * Resolve locked dealer scope.
 * - dealer_code → always embed lock (hide select)
 * - dealer_name on Domo page → page lock (show locked select)
 * - dealer_name on external embed → embed lock (hide select)
 * - external embed with exactly one page-scoped dealer → embed lock
 */
export function resolveDealerScope({
  names = [],
  codes = [],
  dealers = [],
  pageScopedDealers = [],
  externalEmbed = false,
}) {
  if (codes.length === 1) {
    const code = codes[0]
    const match =
      dealers.find(
        (d) => String(d.code || '').toLowerCase() === code.toLowerCase(),
      ) ||
      pageScopedDealers.find(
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
    const match =
      dealers.find((d) => d.name.toLowerCase() === name.toLowerCase()) ||
      pageScopedDealers.find((d) => d.name.toLowerCase() === name.toLowerCase())
    return {
      dealerCode: match?.code ?? null,
      dealerName: name,
      locked: true,
      // Embed programmatic filters should hide the picker even when the host
      // only wires dealer_name through.
      source: externalEmbed ? 'embed' : 'page',
    }
  }

  if (codes.length > 1 || names.length > 1) {
    return null
  }

  // CBI / private embed with JWT or pfilters that never arrive as events:
  // /data/v1 is already scoped to one dealer.
  if (externalEmbed && pageScopedDealers.length === 1) {
    return {
      dealerCode: pageScopedDealers[0].code || null,
      dealerName: pageScopedDealers[0].name || null,
      locked: true,
      source: 'embed',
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

/**
 * Hidden by default. Show when the user must pick, or when a Domo page
 * dealer_name filter keeps the control visible (locked).
 * Always hidden for dealer_code and for external-embed locks.
 */
export function shouldShowDealerSelect({
  dealersLoading,
  dealers = [],
  autoScope,
  hostFilter,
  externalEmbed = false,
}) {
  const codes = hostFilter?.codes ?? []
  const names = hostFilter?.names ?? []

  // Any dealer_code host/embed filter hides the control.
  if (codes.length > 0) return false
  if (autoScope?.source === 'embed') return false

  // On external embeds, never show the picker when a single dealer is locked
  // (CBI pfilters / JWT), even if the filter arrived as dealer_name.
  if (externalEmbed && (names.length === 1 || autoScope?.locked)) return false

  // Domo page dealer_name filter: keep the control visible (locked).
  if (autoScope?.source === 'page' || names.length === 1) return true

  if (dealersLoading && dealers.length === 0) return false

  return dealers.length > 1
}

export function subscribeHostFilters(onChange) {
  let last = { names: [], codes: [] }
  let sawNonEmptyLive = false

  const push = (next) => {
    const normalized = {
      names: [...(next.names ?? [])],
      codes: [...(next.codes ?? [])],
    }
    if (filtersEqual(last, normalized)) return
    last = normalized
    onChange(normalized)
  }

  // Seed once from URL for private embeds that put dealer_code in pfilters.
  const fromUrl = readUrlDealerFilters()
  if (fromUrl.names.length || fromUrl.codes.length) {
    push(fromUrl)
  }

  const handleLive = (filters) => {
    const fromEvent = extractDealerFilter(
      Array.isArray(filters) ? filters : [],
    )

    if (fromEvent.names.length || fromEvent.codes.length) {
      sawNonEmptyLive = true
      push(fromEvent)
      return
    }

    // Empty live payload.
    if (sawNonEmptyLive) {
      // Domo cleared a previously applied filter — do not re-merge stale URL
      // pfilters (that caused the All Dealers sticky lock on dashboards).
      push({ names: [], codes: [] })
      return
    }

    // No non-empty live filter yet — keep URL seed for CBI / private embeds.
    const url = readUrlDealerFilters()
    if (url.names.length || url.codes.length) {
      push(url)
    } else {
      push({ names: [], codes: [] })
    }
  }

  const unsubscribers = []

  if (typeof domo?.onFiltersUpdated === 'function') {
    unsubscribers.push(
      domo.onFiltersUpdated((filters) => {
        handleLive(filters)
      }),
    )
  }

  if (
    typeof domo?.onFiltersUpdate === 'function' &&
    domo.onFiltersUpdate !== domo.onFiltersUpdated
  ) {
    unsubscribers.push(
      domo.onFiltersUpdate((filters) => {
        handleLive(filters)
      }),
    )
  }

  if (!unsubscribers.length) {
    return () => {}
  }

  return () => {
    for (const unsubscribe of unsubscribers) {
      try {
        unsubscribe()
      } catch {
        // ignore
      }
    }
  }
}

export function subscribeCallsDataUpdated(onChange) {
  if (typeof domo?.onDataUpdated !== 'function') {
    return () => {}
  }
  return domo.onDataUpdated((alias) => {
    if (alias === 'calls' || alias == null) onChange(alias)
  })
}

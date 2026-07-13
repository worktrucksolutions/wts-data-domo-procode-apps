export function normalizeDomoRows(response) {
  if (!response) return []

  if (Array.isArray(response)) {
    if (!response.length) return []
    if (!Array.isArray(response[0])) return response
    return response
  }

  if (!Array.isArray(response.rows)) return []

  const { rows, columns } = response
  if (!rows.length) return []

  if (!Array.isArray(rows[0])) return rows

  const names = (columns ?? []).map((col) => {
    if (typeof col === 'string') return col
    return col?.name ?? col?.alias ?? col?.columnName
  })

  if (!names.length) return rows

  return rows.map((row) =>
    Object.fromEntries(names.map((name, index) => [name, row[index]])),
  )
}

function pickField(row, candidates) {
  for (const candidate of candidates) {
    if (candidate in row && row[candidate] != null) {
      return row[candidate]
    }
  }

  const keys = Object.keys(row)
  for (const candidate of candidates) {
    const match = keys.find((key) => key.toLowerCase() === candidate.toLowerCase())
    if (match && row[match] != null) {
      return row[match]
    }
  }

  return undefined
}

function pickYearField(row) {
  for (const key of Object.keys(row)) {
    if (/year/i.test(key) && row[key] != null) {
      return row[key]
    }
  }

  return pickField(row, ['Year', 'year', 'calledAt'])
}

function pickSourceField(row) {
  return pickField(row, ['leadSource', 'Lead Source', 'lead source']) || '(blank)'
}

function pickCountField(row, yearKey, sourceKey) {
  for (const key of Object.keys(row)) {
    if (key === yearKey || key === sourceKey) continue
    if (/count/i.test(key) && row[key] != null) {
      return Number(row[key]) || 0
    }
  }

  for (const key of Object.keys(row)) {
    if (key === yearKey || key === sourceKey) continue
    const value = row[key]
    if (value != null && value !== '' && !Number.isNaN(Number(value))) {
      return Number(value)
    }
  }

  return 0
}

export function toStackedBarData(rawResponse) {
  const rows = normalizeDomoRows(rawResponse)

  if (!rows.length) {
    return { data: [], series: [] }
  }

  const sample = rows[0]
  const yearKey = Object.keys(sample).find((key) => /year/i.test(key)) ?? 'Year'
  const sourceKey =
    Object.keys(sample).find((key) => /lead/i.test(key) && /source/i.test(key)) ??
    'leadSource'

  const byYear = new Map()
  const series = new Set()

  for (const row of rows) {
    const year = String(pickYearField(row) ?? '')
    const source = pickSourceField(row)
    const count = pickCountField(row, yearKey, sourceKey)

    series.add(source)

    if (!byYear.has(year)) {
      byYear.set(year, { year })
    }

    byYear.get(year)[source] = count
  }

  const data = [...byYear.values()].sort(
    (left, right) => Number(left.year) - Number(right.year),
  )

  return {
    data,
    series: [...series].sort(),
  }
}

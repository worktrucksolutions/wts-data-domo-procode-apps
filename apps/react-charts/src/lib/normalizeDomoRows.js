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

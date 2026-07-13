function parseCsv(text) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    const next = text[i + 1]

    if (quoted) {
      if (char === '"' && next === '"') {
        cell += '"'
        i += 1
      } else if (char === '"') {
        quoted = false
      } else {
        cell += char
      }
      continue
    }

    if (char === '"') {
      quoted = true
    } else if (char === ',') {
      row.push(cell)
      cell = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && next === '\n') i += 1
      row.push(cell)
      if (row.some((value) => value !== '')) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += char
    }
  }

  if (cell.length || row.length) {
    row.push(cell)
    if (row.some((value) => value !== '')) rows.push(row)
  }

  return rows
}

function cleanPhone(value) {
  if (value == null) return ''
  return String(value).replace(/^'/, '').trim()
}

function formatPhone(value) {
  const digits = cleanPhone(value).replace(/\D/g, '')
  if (digits.length === 11 && digits.startsWith('1')) {
    const local = digits.slice(1)
    return `(${local.slice(0, 3)}) ${local.slice(3, 6)}-${local.slice(6)}`
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
  }
  return cleanPhone(value)
}

export function parseCallsCsv(text) {
  const rows = parseCsv(text)
  if (!rows.length) return []

  const headers = rows[0].map((header) => String(header).trim())
  return rows.slice(1).map((values, index) => {
    const record = Object.fromEntries(headers.map((header, i) => [header, values[i] ?? '']))
    const datetime = record.call_datetime ? new Date(record.call_datetime) : null
    const talkSeconds = Number(record.talk_time) || 0

    return {
      id: record.ctm_id || `row-${index}`,
      callDatetime: datetime && !Number.isNaN(datetime.getTime()) ? datetime : null,
      contactName: String(record.contact_name || '').trim(),
      contactPhone: formatPhone(record.contact_phone),
      contactCity: String(record.contact_city || '').trim(),
      contactState: String(record.contact_state || '').trim(),
      talkTimeSeconds: talkSeconds,
      summary: String(record.summary || '').trim(),
      callStatus: String(record.call_status || '').trim(),
      callCategory: String(record.call_category || '').trim() || '(not set)',
    }
  })
}

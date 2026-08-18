/**
 * Logical snake_case names (app) → Domo Title Case / spaced column names.
 * Manifest `fields` aliases use the same snake keys for /data/v1.
 */
export const COLUMNS = {
  ctm_id: 'CTM ID',
  dealer_numeric_id: 'Dealer Numeric ID',
  call_datetime: 'CalledAt',
  dealer_name: 'Dealer Name',
  lead_source: 'Lead Source',
  dealer_id: 'Dealer ID',
  contact_name: 'Contact Name',
  contact_phone: 'Contact Phone',
  duration: 'Duration',
  ring_time: 'Ring Time',
  hold_time: 'Hold Time',
  talk_time: 'Talk Time',
  audio_url: 'Audio',
  transcription_url: 'Transcription',
  call_status: 'Call Status',
  dealer_code: 'Dealer Code',
  summary: 'Summary',
  contact_city: 'Contact City',
  call_category_reason: 'Call Category Reason',
  contact_state: 'Contact State',
  tracking_number: 'Tracking Number Formatted',
  call_category: 'Call Category',
  months_ago: 'Months Ago',
  year_month: 'Year Month',
  days_ago: 'Day Ago',
  package: 'Base Package Mapped',
}

/** Domo physical column name for a logical key. */
export function col(logical) {
  return COLUMNS[logical] ?? logical
}

/**
 * SQL identifier — backtick-quote when the Domo name has spaces or mixed case
 * that needs quoting.
 */
export function sqlCol(logical) {
  const name = col(logical)
  if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) return name
  return `\`${name.replace(/`/g, '``')}\``
}

/**
 * /data/v1 field name. Prefer logical snake alias (manifest fields mapping);
 * fall back to encoding the physical Title Case name.
 */
export function v1Col(logical) {
  if (logical in COLUMNS) return logical
  return encodeURIComponent(col(logical))
}

/** Comma-separated /data/v1 fields= list from logical names. */
export function v1Fields(...logicals) {
  return logicals.map(v1Col).join(',')
}

/** pickField candidates: logical alias then Domo display name. */
export function fieldCandidates(logical) {
  const physical = col(logical)
  if (physical === logical) return [logical]
  return [logical, physical]
}

/**
 * Logical snake_case names (app) → physical column names in dataset
 * c6ee2869-8010-4b01-87af-4c9e2e218559.
 *
 * Domo Pro Code syncs each physical column to an alias by replacing runs of
 * non-alphanumerics with `_` (e.g. `Call Category` → `Call_Category`).
 * /data/v1 uses the alias; SQL uses backtick-quoted physical names.
 */
export const COLUMNS = {
  ctm_id: 'CTM ID',
  dealer_numeric_id: 'Dealer Numeric ID',
  call_datetime: 'CalledAt',
  year_month: 'Year Month',
  dealer_name: 'Dealer Name',
  dealer_code: 'Dealer Code',
  lead_source: 'Lead Source',
  contact_name: 'Contact Name',
  contact_phone: 'Contact Phone',
  contact_city: 'Contact City',
  contact_state: 'Contact State',
  duration: 'Duration',
  ring_time: 'Ring Time',
  hold_time: 'Hold Time',
  talk_time: 'Talk Time',
  call_status: 'Call Status',
  summary: 'Summary',
  call_category: 'Call Category',
  call_category_reason: 'Call Category Reason',
  tracking_number: 'Tracking Number Formatted',
  package: 'Base Package Mapped',
}

/** Domo physical column name for a logical key. */
export function col(logical) {
  return COLUMNS[logical] ?? logical
}

/** Domo Pro Code default alias for a physical column name. */
export function toAlias(physical) {
  return String(physical).trim().replace(/[^A-Za-z0-9]+/g, '_')
}

/** SQL identifier — backtick-quote when the physical name needs quoting. */
export function sqlCol(logical) {
  const name = col(logical)
  if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) return name
  return `\`${name.replace(/`/g, '``')}\``
}

/** /data/v1 field name: the manifest alias (e.g. `CalledAt`, `Year_Month`). */
export function v1Col(logical) {
  return toAlias(col(logical))
}

/** Comma-separated /data/v1 fields= list from logical names. */
export function v1Fields(...logicals) {
  return logicals.map(v1Col).join(',')
}

/** pickField candidates: manifest alias, physical name, then logical key. */
export function fieldCandidates(logical) {
  return [...new Set([v1Col(logical), col(logical), logical])]
}

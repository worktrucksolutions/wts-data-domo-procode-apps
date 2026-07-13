import domo from 'ryuu.js'

const DATASET_ALIAS = 'calls'

/**
 * Official Data API: /data/v1/:alias
 * Vite + @domoinc/ryuu-proxy forwards these to your Domo instance.
 */
export function fetchCallsByYearAndLeadSource() {
  const qs = [
    "fields=Lead Source,CalledAt",
    "dategrain='CalledAt' by year",
    "count='CTM ID'",
    "groupby='Lead Source'",
    'limit=1000',
  ].join('&')

  return domo.get(`/data/v1/${DATASET_ALIAS}?${qs}`, {
    format: 'array-of-objects',
  })
}

export function probeCallsDataset() {
  return domo.get(`/data/v1/${DATASET_ALIAS}?limit=1`, {
    format: 'array-of-objects',
  })
}

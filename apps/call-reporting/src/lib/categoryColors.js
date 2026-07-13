export const CATEGORY_COLORS = {
  'Sales Lead': { bg: '#c8e6c9', color: '#1b5e20', dot: '#43a047' },
  'Super Lead': { bg: '#a5d6a7', color: '#1b5e20', dot: '#2e7d32' },
  'Service Call': { bg: '#e8f5e9', color: '#2e7d32', dot: '#66bb6a' },
  'Sales Followup': { bg: '#dcedc8', color: '#33691e', dot: '#7cb342' },
  'Spam Call': { bg: '#ffcdd2', color: '#b71c1c', dot: '#f44336' },
  'Wrong Number': { bg: '#ef9a9a', color: '#b71c1c', dot: '#e53935' },
  'Customer Complaint': { bg: '#ffcdd2', color: '#c62828', dot: '#ef5350' },
  'Unanswered Call': { bg: '#e0e0e0', color: '#424242', dot: '#757575' },
  'Abandoned Call': { bg: '#eeeeee', color: '#616161', dot: '#9e9e9e' },
  'Busy Signal': { bg: '#f5f5f5', color: '#757575', dot: '#bdbdbd' },
  'Mailbox full': { bg: '#eeeeee', color: '#616161', dot: '#9e9e9e' },
  Uncategorized: { bg: '#f5f5f5', color: '#757575', dot: '#bdbdbd' },
  '(not set)': { bg: '#fafafa', color: '#9e9e9e', dot: '#bdbdbd' },
  Unknown: { bg: '#f5f5f5', color: '#757575', dot: '#bdbdbd' },
}

export const CATEGORY_FALLBACK = { bg: '#eceff1', color: '#546e7a', dot: '#90a4ae' }

export function categoryStyle(value) {
  const key = value == null || value === '' ? '(not set)' : String(value)
  return CATEGORY_COLORS[key] || CATEGORY_FALLBACK
}

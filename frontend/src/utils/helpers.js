// Shared helpers used across pages.

/** Today's date as YYYY-MM-DD in the user's local time zone (toISOString() uses UTC and is off by a day near midnight). */
export const todayLocal = () => toLocalDateString(new Date())

export const toLocalDateString = (d) => {
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** True if a YYYY-MM-DD date is strictly before today (local). Due today is not past due. */
export const isPastDate = (dateStr) => !!dateStr && dateStr < todayLocal()

/** Converts empty strings to null so optional fields are not sent as "" to the API. */
export const cleanPayload = (obj) =>
  Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, typeof v === 'string' && v.trim() === '' ? null : v]))

/** Best human-readable message from an axios error. */
export const errorMessage = (err, fallback = 'Something went wrong') => {
  const data = err?.response?.data
  if (data?.data && typeof data.data === 'object' && !Array.isArray(data.data)) {
    const first = Object.values(data.data)[0]
    if (typeof first === 'string') return first
  }
  if (data?.message) return data.message
  if (err?.code === 'ECONNABORTED') return 'The server took too long to respond'
  if (!err?.response) return 'Cannot reach the server. Check your connection.'
  return fallback
}

export const formatCurrency = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

export const formatDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')

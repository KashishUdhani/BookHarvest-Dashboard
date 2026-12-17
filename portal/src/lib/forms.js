// Shared field checks for the service-agreement and enrollment forms.

export function parseOptionalWholeNumber(raw, { min = 0 } = {}) {
  if (raw === '' || raw === null || raw === undefined) return { value: null, error: '' }
  const n = typeof raw === 'number' ? raw : Number(String(raw).trim())
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < min) {
    return {
      value: null,
      error: `Enter a whole number of ${min} or higher, or leave this blank.`,
    }
  }
  return { value: n, error: '' }
}

export function parseEmail(raw) {
  const email = String(raw || '').trim()
  if (!email) return { value: '', error: 'Enter an email address.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { value: email, error: 'Enter an email address like name@organization.org.' }
  }
  return { value: email, error: '' }
}

export function splitContactName(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return { first: '', last: '' }
  if (parts.length === 1) return { first: parts[0], last: '' }
  return { first: parts[0], last: parts.slice(1).join(' ') }
}

export function joinContactName(first, last) {
  return [String(first || '').trim(), String(last || '').trim()].filter(Boolean).join(' ')
}

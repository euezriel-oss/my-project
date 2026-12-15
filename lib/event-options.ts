export const CITY = 'Bacolod City'

export const VENUE_TYPES = [
  'Church',
  'Hotel',
  'Resort',
  'Function hall or events place',
  'Restaurant',
  'Garden or outdoor',
  'Private home',
  'Other',
] as const

export const OCCASION_OPTIONS: Record<string, readonly string[]> = {
  Wedding: ['Church wedding', 'Civil wedding', 'Garden wedding', 'Beach wedding'],
  Debut: ['Traditional debut', 'Themed debut party'],
  Birthday: ['First birthday', 'Kids birthday party', 'Adult birthday party', 'Milestone birthday'],
  Christening: ['Baptism ceremony and reception', 'Christening reception'],
  Corporate: ['Company anniversary', 'Christmas party', 'Team building', 'Product launch', 'Conference or seminar', 'Awarding ceremony'],
  Other: [],
} as const

// Constructed from strings: unicode property escapes need ES2018, above the TS target.
const ALLOWED_PATTERN = new RegExp("^[\\p{L}\\p{N} .,'&()#/-]+$", 'u')
const LETTER_PATTERN = new RegExp('\\p{L}', 'u')
const RUN_PATTERN = /(.)\1{4,}/
const HTML_PATTERN = /[<>]/
const URL_PATTERN = /https?:\/\/|www\./i
const DOMAIN_PATTERN = /\b[a-z0-9-]+\.(com|net|org|ph|io|co|dev|app|me|online|site|xyz)\b/i

function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ')
}

function countLetters(value: string): number {
  let count = 0
  for (const ch of value) if (LETTER_PATTERN.test(ch)) count++
  return count
}

export function findListedOption(value: string, options: readonly string[]): string | null {
  const normalized = normalizeText(value).toLowerCase()
  for (const opt of options) {
    if (normalizeText(opt).toLowerCase() === normalized) return opt
  }
  return null
}

export function validateCustomText(value: string): { ok: true; value: string } | { ok: false; error: string } {
  const normalized = normalizeText(value)

  if (normalized.length < 3 || normalized.length > 80) {
    return { ok: false, error: 'Must be between 3 and 80 characters.' }
  }

  if (countLetters(normalized) < 3) {
    return { ok: false, error: 'Must contain at least 3 letters.' }
  }

  if (RUN_PATTERN.test(normalized)) {
    return { ok: false, error: 'Cannot contain a run of 5 or more identical characters.' }
  }

  if (HTML_PATTERN.test(normalized)) {
    return { ok: false, error: 'HTML is not allowed.' }
  }

  if (URL_PATTERN.test(normalized) || DOMAIN_PATTERN.test(normalized)) {
    return { ok: false, error: 'URLs are not allowed.' }
  }

  if (!ALLOWED_PATTERN.test(normalized)) {
    return { ok: false, error: 'Contains disallowed characters.' }
  }

  return { ok: true, value: normalized }
}

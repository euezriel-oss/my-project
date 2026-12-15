import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

// C1: a chosen calendar date can be cleared by clicking it again or with a
// Clear button; the date is required before sending; the day buttons expose
// aria-pressed. onSelect must allow null so a clear actually reaches the form.
const calendar = readFileSync('components/AvailabilityCalendar.tsx', 'utf8')
const form = readFileSync('components/BookingRequestForm.tsx', 'utf8')

describe('C1 calendar date clear and required date', () => {
  it('lets onSelect receive null so the date can be cleared', () => {
    expect(calendar).toMatch(/onSelect\?:\s*\(date:\s*string\s*\|\s*null\)\s*=>\s*void/)
  })

  it('toggles the same date off on a second click', () => {
    expect(calendar).toMatch(/onSelect\?\.\(\s*selectedDate\s*===\s*date\s*\?\s*null\s*:\s*date\s*\)/)
  })

  it('exposes a Clear date button that resets the selection', () => {
    expect(calendar).toMatch(/Clear date/)
    expect(calendar).toMatch(/onSelect\?\.\(null\)/)
  })

  it('marks the selected day with aria-pressed', () => {
    expect(calendar).toMatch(/aria-pressed=\{selectedDate === date\}/)
  })

  it('keeps the date required and resets field errors on clear', () => {
    expect(form).toMatch(/if \(!eventDate\) nextErrors\.eventDate/)
    expect(form).toMatch(/onSelect=\{\(date\) =>/)
    expect(form).toMatch(/setEventDate\(date \|\| ''\)/)
  })
})

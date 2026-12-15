import { describe, expect, it } from 'vitest'
import {
  CITY,
  VENUE_TYPES,
  OCCASION_OPTIONS,
  findListedOption,
  validateCustomText,
} from '@/lib/event-options'

describe('shared event options', () => {
  it('fixes the city to Bacolod City', () => {
    expect(CITY).toBe('Bacolod City')
  })

  it('lists the venue types in the specified order', () => {
    expect([...VENUE_TYPES]).toEqual([
      'Church', 'Hotel', 'Resort', 'Function hall or events place',
      'Restaurant', 'Garden or outdoor', 'Private home', 'Other',
    ])
  })

  it('lists occasion categories with specific occasions', () => {
    for (const category of ['Wedding', 'Debut', 'Birthday', 'Christening', 'Corporate', 'Other']) {
      expect(Object.keys(OCCASION_OPTIONS)).toContain(category)
    }
    expect(OCCASION_OPTIONS.Wedding).toContain('Church wedding')
    expect(OCCASION_OPTIONS.Wedding).toContain('Civil wedding')
  })

  it('matches listed values ignoring case and extra spaces', () => {
    expect(findListedOption('  san   SEBASTIAN cathedral ', ['San Sebastian Cathedral'])).toBe('San Sebastian Cathedral')
    expect(findListedOption('church wedding', ['Church wedding', 'Civil wedding'])).toBe('Church wedding')
    expect(findListedOption('Somewhere else', ['San Sebastian Cathedral'])).toBeNull()
  })
})

describe('custom venue/occasion safe-text rules', () => {
  it('accepts normal custom values and collapses repeated spaces', () => {
    expect(validateCustomText('  Our   Family   Garden  ')).toEqual({ ok: true, value: 'Our Family Garden' })
    expect(validateCustomText("Lola's Garden & Events Place (North)")).toEqual({ ok: true, value: "Lola's Garden & Events Place (North)" })
    expect(validateCustomText('House #12, Block 3 / Phase 2')).toEqual({ ok: true, value: 'House #12, Block 3 / Phase 2' })
  })

  it('accepts letters of any language', () => {
    expect(validateCustomText('Café Niño Hall')).toEqual({ ok: true, value: 'Café Niño Hall' })
  })

  it('rejects values shorter than 3 or longer than 80 characters', () => {
    expect(validateCustomText('ab').ok).toBe(false)
    expect(validateCustomText('a'.repeat(81)).ok).toBe(false)
    expect(validateCustomText('ab '.repeat(27).trim()).ok).toBe(true)
  })

  it('rejects values with fewer than 3 letters', () => {
    expect(validateCustomText('123 456').ok).toBe(false)
    expect(validateCustomText('12 ab').ok).toBe(false)
    expect(validateCustomText('123 abc').ok).toBe(true)
  })

  it('rejects runs of 5 or more identical characters', () => {
    expect(validateCustomText('aaaaa Hall').ok).toBe(false)
    expect(validateCustomText('Venue !!!!!!').ok).toBe(false)
    expect(validateCustomText('aaaa Hall').ok).toBe(true)
  })

  it('rejects HTML and URLs', () => {
    expect(validateCustomText('<script>alert(1)</script>').ok).toBe(false)
    expect(validateCustomText('Bold <b> Hall').ok).toBe(false)
    expect(validateCustomText('see http://evil.example').ok).toBe(false)
    expect(validateCustomText('see https://evil.example').ok).toBe(false)
    expect(validateCustomText('www.evil.example').ok).toBe(false)
    expect(validateCustomText('visit evil.com now').ok).toBe(false)
  })

  it('rejects characters outside the allowed set', () => {
    expect(validateCustomText('Hall; DROP TABLE').ok).toBe(false)
    expect(validateCustomText('Hall @ Home').ok).toBe(false)
    expect(validateCustomText('Hall = Home').ok).toBe(false)
    expect(validateCustomText('Halls "R" Us').ok).toBe(false)
  })

  it('rejects empty and whitespace-only values', () => {
    expect(validateCustomText('').ok).toBe(false)
    expect(validateCustomText('   ').ok).toBe(false)
  })
})

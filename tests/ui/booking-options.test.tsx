import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

const form = readFileSync('components/BookingRequestForm.tsx', 'utf8')
const combobox = readFileSync('components/FilterableCombobox.tsx', 'utf8')
const options = readFileSync('lib/event-options.ts', 'utf8')
const owner = readFileSync('app/owner/bookings/[id]/page.tsx', 'utf8')

describe('C2 dependent venue and occasion controls', () => {
  it('keeps Bacolod City fixed and offers every venue type in order', () => {
    expect(form).toContain('CITY')
    expect(form).toContain('Venue type')
    expect(form).toContain('VENUE_TYPES.map')
    expect(options.indexOf("'Church'")).toBeLessThan(options.indexOf("'Hotel'"))
  })

  it('resets venue when its parent type changes and disables it before then', () => {
    expect(form).toMatch(/setVenueType\([^)]*\)[\s\S]{0,150}setVenue\(''\)/)
    expect(form).toContain('disabled={submitting || !venueType}')
  })

  it('loads venues of the selected type and sends the dependent fields in both flows', () => {
    expect(form).toContain('fetch(`/api/venues?type=${encodeURIComponent(venueType)}`')
    expect(form).toContain("form.set('venueType', venueType)")
    expect(form).toContain("form.set('occasionCategory', occasionCategory)")
    expect(form).toContain('venueType,')
  })

  it('resets the specific occasion when its category changes', () => {
    expect(form).toMatch(/setOccasionCategory\([^)]*\)[\s\S]{0,150}setEventType\(''\)/)
    expect(form).toContain('disabled={submitting || !occasionCategory}')
    expect(form).toContain('OCCASION_OPTIONS[occasionCategory]')
  })
})

describe('C2 accessible filtering combobox', () => {
  it('exposes combobox, popup, expanded and active-descendant semantics', () => {
    expect(combobox).toContain('role="combobox"')
    expect(combobox).toContain('aria-expanded={open}')
    expect(combobox).toContain('aria-controls={listboxId}')
    expect(combobox).toContain('aria-activedescendant=')
    expect(combobox).toContain('role="listbox"')
    expect(combobox).toContain('role="option"')
  })

  it('filters typed options and exposes the custom entry as the last option', () => {
    expect(combobox).toContain('Use "')
    expect(combobox).toContain('" as a custom ')
    expect(combobox).toContain('filteredOptions')
    expect(combobox).toContain('customOption')
    expect(combobox.indexOf('filteredOptions.map')).toBeLessThan(combobox.indexOf('customOption &&'))
  })

  it('supports arrows, Enter, Escape and selection', () => {
    for (const key of ["'ArrowDown'", "'ArrowUp'", "'Enter'", "'Escape'"]) expect(combobox).toContain(key)
    expect(combobox).toContain('select(activeIndex < filteredOptions.length ? filteredOptions[activeIndex] : value.trim())')
    expect(combobox).toContain('onClick={() => select(option)}')
  })
})

describe('C2 owner custom venue handling', () => {
  it('explains typed venues and offers a one-click add action', () => {
    expect(owner).toContain('Typed by client, not in the list')
    expect(owner).toContain('Add to venue list')
    expect(owner).toContain('booking.venueIsCustom')
  })

  it('submits the original venue type and booking id, then refreshes', () => {
    expect(owner).toContain("fetch('/api/venues'")
    expect(owner).toContain('bookingId: booking.id')
    expect(owner).toContain('type: booking.venueType')
    expect(owner).toContain('await fetchBooking()')
  })
})

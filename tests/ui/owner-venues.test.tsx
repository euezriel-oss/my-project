import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const page = readFileSync(path.join(process.cwd(), 'app/owner/venues/page.tsx'), 'utf8')

describe('A3 owner venue management UI', () => {
  it('loads the full owner venue listing', () => {
    expect(page).toContain("fetch('/api/venues')")
  })

  it('groups venues by the shared venue type list', () => {
    expect(page).toContain("import { VENUE_TYPES } from '@/lib/event-options'")
    expect(page).toContain('groups.set(venueType, [])')
    expect(page).toContain('grouped.map(([venueType, list])')
  })

  it('adds venues through POST and edits through PATCH with a pre-filled dialog', () => {
    expect(page).toContain("method: 'POST'")
    expect(page).toContain("method: 'PATCH'")
    expect(page).toContain('const openEdit = (venue: Venue)')
    expect(page).toContain('setEditingId(venue.id)')
    expect(page).toContain("editingId ? 'Edit Venue' : 'Add Venue'")
  })

  it('deactivates and reactivates through isActive, never hard-deleting', () => {
    expect(page).toContain('body: JSON.stringify({ isActive: !venue.isActive })')
    expect(page).not.toContain("method: 'DELETE'")
  })

  it('confirms deactivation with the app dialog, never window.confirm', () => {
    expect(page).toContain('askConfirmation({')
    expect(page).toContain("confirmLabel: 'Deactivate'")
    expect(page).toContain('destructive: true')
    expect(page).not.toContain('window.confirm')
  })

  it('marks inactive venues and keeps their history note', () => {
    expect(page).toContain('Inactive</span>')
    expect(page).toContain('Existing bookings keep their venue.')
  })
})

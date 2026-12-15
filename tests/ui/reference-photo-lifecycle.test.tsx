import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

// C3: reference photos show thumbnails, per-photo Remove, Remove all,
// object-URL revocation on remove, same-file re-selection allowed,
// count/size labels.
const form = readFileSync('components/BookingRequestForm.tsx', 'utf8')

describe('C3 reference photo lifecycle', () => {
  it('renders thumbnails for selected reference photos', () => {
    expect(form).toMatch(/referencePhotos.*preview/)
    expect(form).toMatch(/object-fit.*cover|object-cover/)
    expect(form).toMatch(/URL\.createObjectURL|createObjectURL/)
  })

  it('has a per-photo Remove button that revokes the object URL', () => {
    expect(form).toMatch(/Remove/)
    expect(form).toMatch(/URL\.revokeObjectURL|revokeObjectURL/)
  })

  it('has a Remove all button', () => {
    expect(form).toMatch(/Remove all/)
  })

  it('allows re-selecting the same file after removal', () => {
    expect(form).toMatch(/onChange.*files/)
    expect(form).not.toMatch(/value=.*files/) // file input must be uncontrolled for same-file re-selection
  })

  it('shows the selected count against the six-photo limit and the total size', () => {
    expect(form).toMatch(/referencePhotos\.length\} of 6 photos/)
    expect(form).toMatch(/MB total/)
  })
})

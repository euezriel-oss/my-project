import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

// Source assertions guard the A1 owner contract; API tests cover the real
// upload/replace/remove behavior and public serving.
const page = readFileSync('app/owner/packages/page.tsx', 'utf8')

describe('A1 owner package photo controls', () => {
  it('accepts only jpeg, png and webp with a 5 MB client check', () => {
    expect(page).toContain('accept="image/jpeg,image/png,image/webp"')
    expect(page).toContain('5 * 1024 * 1024')
  })

  it('previews the selected photo and revokes object URLs', () => {
    expect(page).toContain('URL.createObjectURL')
    expect(page).toContain('URL.revokeObjectURL')
  })

  it('uploads or replaces through the photo endpoint with alt text', () => {
    expect(page).toMatch(/fetch\(`\/api\/packages\/\$\{editingId\}\/photo`,\s*{\s*method: 'POST'/)
    expect(page).toContain("form.set('alt'")
    expect(page).toContain('package-photo-alt')
  })

  it('removes photos with a confirmation dialog, not window.confirm', () => {
    expect(page).toMatch(/handleRemovePhoto[\s\S]*?askConfirmation\(/)
    expect(page).toMatch(/method: 'DELETE'/)
    expect(page).not.toContain('window.confirm')
  })

  it('uses accessible contrast for destructive package actions', () => {
    expect(page).not.toContain('bg-red-50 text-red-600')
    expect(page.match(/bg-red-50 text-red-700/g)).toHaveLength(2)
  })

  it('makes scrollable inclusions keyboard focusable and named', () => {
    expect(page).toMatch(/<ul\s+tabIndex=\{0\}\s+aria-label=\{`Key inclusions for \$\{pkg\.name\}`\}/)
    expect(page).toContain('focus:ring-2 focus:ring-teal')
  })
})

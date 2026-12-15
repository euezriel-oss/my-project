import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const page = readFileSync(path.join(process.cwd(), 'app/owner/gallery/page.tsx'), 'utf8')
const browser = readFileSync(path.join(process.cwd(), 'app/(public)/gallery/GalleryBrowser.tsx'), 'utf8')

describe('A2 owner gallery management UI', () => {
  it('lists every image including hidden ones for the owner', () => {
    expect(page).toContain('/api/gallery?includeHidden=true')
  })

  it('uploads through multipart form data with the required metadata', () => {
    expect(page).toContain("form.set('image', file)")
    expect(page).toContain("form.set('title', title)")
    expect(page).toContain("form.set('category', category)")
    expect(page).toContain("form.set('alt', alt)")
    expect(page).toContain("fetch('/api/gallery', { method: 'POST', body: form })")
    expect(page).toContain('accept="image/jpeg,image/png,image/webp"')
  })

  it('edits existing images through PATCH with a pre-filled dialog', () => {
    expect(page).toContain('const openEdit = (img: GalleryItem)')
    expect(page).toContain('setEditingId(img.id)')
    expect(page).toContain("method: 'PATCH'")
    expect(page).toContain("editingId ? 'Edit Gallery Image' : 'Upload Gallery Image'")
    // The file input is only required for new uploads.
    expect(page).toContain('{!editingId && (')
  })

  it('supports reorder, hide/show, and delete', () => {
    expect(page).toContain("handleReorder(img.id, 'up')")
    expect(page).toContain("handleReorder(img.id, 'down')")
    expect(page).toContain('handleUpdate(img.id, { isVisible: !img.isVisible })')
    expect(page).toContain("fetch(`/api/gallery/${id}`, { method: 'DELETE' })")
  })

  it('confirms deletion with the app dialog, never window.confirm', () => {
    expect(page).toContain('askConfirmation({')
    expect(page).toContain('destructive: true')
    expect(page).not.toContain('window.confirm')
  })

  it('renders uploaded and seeded photos through the shared src helper', () => {
    expect(page).toContain('galleryImageSrc(img.file)')
    expect(browser).toContain('galleryImageSrc(image.file)')
    expect(browser).toContain('galleryImageSrc(lightboxOpen.file)')
  })

  it('public gallery reads from the database API', () => {
    expect(browser).toContain("fetch('/api/gallery')")
  })

  it('an empty database result replaces the static fallback instead of resurrecting it', () => {
    // If the owner hides or deletes every image, the public gallery must show
    // empty — not silently fall back to the 19 seeded static photos.
    expect(browser).toContain('Array.isArray(data.images)')
    expect(browser).not.toContain('data.images.length > 0')
  })
})

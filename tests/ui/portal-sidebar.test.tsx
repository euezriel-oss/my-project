import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const sidebar = readFileSync(path.join(process.cwd(), 'components/PortalSidebar.tsx'), 'utf8')
const portalLayout = readFileSync(path.join(process.cwd(), 'components/PortalLayout.tsx'), 'utf8')

describe('A4 shared owner/sub-admin sidebar', () => {
  it('is one shared component rendered by the portal layout both roles use', () => {
    expect(portalLayout).toContain("import { PortalSidebar } from './PortalSidebar'")
    expect(portalLayout).toContain('<PortalSidebar')
    // The client portal keeps its existing navigation.
    expect(portalLayout).toContain("role !== 'CLIENT'")
  })

  it('gives the owner the full portal navigation', () => {
    for (const href of [
      '/owner/dashboard', '/owner/bookings', '/owner/calendar', '/owner/payments',
      '/owner/chat', '/owner/receipts', '/owner/packages', '/owner/gallery',
      '/owner/venues', '/owner/clients', '/owner/sub-admins', '/owner/ratings',
      '/owner/inventory', '/owner/preparation', '/owner/reports',
      '/owner/notifications', '/owner/settings',
    ]) {
      expect(sidebar).toContain(href)
    }
  })

  it('restricts the sub-admin sidebar to their existing three destinations', () => {
    expect(sidebar).toContain("'/sub-admin/dashboard'")
    expect(sidebar).toContain("'/sub-admin/schedule'")
    expect(sidebar).toContain("'/sub-admin/notifications'")
    // Sub-admins never get owner or client communication/finance destinations.
    for (const href of ['/sub-admin/chat', '/sub-admin/payments', '/sub-admin/receipts', '/sub-admin/clients']) {
      expect(sidebar).not.toContain(href)
    }
    // Owner links live in the owner group, marked MASTER_ADMIN only.
    expect(sidebar).toMatch(/roles:\s*\['MASTER_ADMIN'\]/)
    expect(sidebar).toMatch(/roles:\s*\['SUB_ADMIN'\]/)
  })

  it('filters items by the session role', () => {
    expect(sidebar).toMatch(/item\.roles\.includes\(role\)/)
  })

  it('marks the active destination and labels the nav for assistive tech', () => {
    expect(sidebar).toContain('usePathname')
    expect(sidebar).toContain("aria-current={active ? 'page' : undefined}")
    expect(sidebar).toMatch(/aria-label="[^"]*navigation/i)
  })

  it('is desktop-only so mobile keeps the existing navbar menu', () => {
    expect(sidebar).toMatch(/hidden\s+lg:/)
  })
})

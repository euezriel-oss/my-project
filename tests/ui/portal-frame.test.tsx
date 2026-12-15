import { vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

vi.mock('next/navigation', () => ({
  usePathname: () => '/owner/dashboard',
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  redirect: vi.fn(),
}))

vi.mock('@/components/LiveUpdatesProvider', () => ({
  LiveUpdatesProvider: ({ children }: { children: React.ReactNode }) => children,
  useSharedLiveUpdates: () => ({
    notices: [],
    setNotices: vi.fn(),
    notificationUnread: 0,
    setNotificationUnread: vi.fn(),
    chatUnread: 0,
    refresh: vi.fn(),
  }),
}))

vi.mock('@/components/FeedbackProvider', () => ({
  FeedbackProvider: ({ children }: { children: React.ReactNode }) => children,
}))

vi.mock('@/components/Dialog', () => ({
  Dialog: ({ children }: { children: React.ReactNode }) => children,
  useFeedback: () => ({
    toast: vi.fn(),
    confirm: vi.fn().mockResolvedValue(true),
  }),
}))

vi.mock('@/lib/session', () => ({
  getSession: vi.fn(),
  requireMasterAdmin: vi.fn(),
  dashboardFor: (role: string) => role === 'MASTER_ADMIN' ? '/owner/dashboard' : '/sub-admin/dashboard',
  UserRole: {} as any,
}))

import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { PortalLayout } from '@/components/PortalLayout'
import { PortalSidebar } from '@/components/PortalSidebar'
import { PortalProvider } from '@/components/PortalProvider'
import type { AppUser } from '@/components/Navbar'

describe('Admin portal frame — fixed shell with scrolling sidebar & content', () => {
  const ownerUser: AppUser & { isActive: boolean } = {
    id: 'u1',
    email: 'owner@test.com',
    role: 'MASTER_ADMIN',
    isActive: true,
    firstName: 'Owner',
    lastName: 'Admin',
  }

  const subAdminUser: AppUser & { isActive: boolean } = {
    id: 'u2',
    email: 'sub@test.com',
    role: 'SUB_ADMIN',
    isActive: true,
    firstName: 'Sub',
    lastName: 'Admin',
  }

  const clientUser: AppUser = {
    id: 'u3',
    email: 'client@test.com',
    role: 'CLIENT',
    firstName: 'Client',
    lastName: 'User',
  }

  it('Navbar returns null for admin inside the staff portal frame', () => {
    const markup = renderToStaticMarkup(<PortalProvider user={ownerUser} staffPortal><Navbar /></PortalProvider>)
    expect(markup).toBe('')
  })

  it('Navbar returns null for sub-admin inside the staff portal frame', () => {
    const markup = renderToStaticMarkup(<PortalProvider user={subAdminUser} staffPortal><Navbar /></PortalProvider>)
    expect(markup).toBe('')
  })

  it('staff keep the public navbar and footer outside the staff portal frame', () => {
    const markup = renderToStaticMarkup(<PortalProvider user={ownerUser}><Navbar /><Footer /></PortalProvider>)
    expect(markup).toContain('Main navigation')
    expect(markup).toContain('Bacolod City')
  })

  it('Navbar returns normal header for client', () => {
    const markup = renderToStaticMarkup(<PortalProvider user={clientUser}><Navbar /></PortalProvider>)
    expect(markup).toContain('Packages')
    expect(markup).toContain('My Bookings')
    expect(markup).toContain('Custom Plan')
  })

  it('Footer returns null for admin inside the staff portal frame', () => {
    const markup = renderToStaticMarkup(<PortalProvider user={ownerUser} staffPortal><Footer /></PortalProvider>)
    expect(markup).toBe('')
  })

  it('Footer returns null for sub-admin inside the staff portal frame', () => {
    const markup = renderToStaticMarkup(<PortalProvider user={subAdminUser} staffPortal><Footer /></PortalProvider>)
    expect(markup).toBe('')
  })

  it('Footer returns normal footer for client', () => {
    const markup = renderToStaticMarkup(<PortalProvider user={clientUser}><Footer /></PortalProvider>)
    expect(markup).toContain('eventguru')
    expect(markup).toContain('Bacolod City')
  })

  it('Navbar with variant="portal" for owner renders utility header without public navigation', () => {
    const markup = renderToStaticMarkup(
      <PortalProvider user={ownerUser}><Navbar variant="portal" /></PortalProvider>
    )
    // No public brand or nav
    expect(markup).not.toContain('Main navigation')
    expect(markup).not.toContain('eventguru home')
    expect(markup).not.toContain('More')
    // Utility controls present
    expect(markup).toContain('Sign out') // aria-label on logout button
    expect(markup).toContain('Profile') // aria-label on profile link
    expect(markup).toContain('unread notifications')
    expect(markup).toContain('Chat')
    expect(markup).toContain('Open menu')
  })

  it('profile link accessible name includes its visible first name', () => {
    const markup = renderToStaticMarkup(
      <PortalProvider user={ownerUser}><Navbar variant="portal" /></PortalProvider>
    )
    expect(markup).toContain('<span class="max-w-20 truncate">Owner</span>')
    expect(markup).toContain('aria-label="Profile: Owner"')
  })

  it('Navbar with variant="portal" for sub-admin renders utility header with profile', () => {
    const markup = renderToStaticMarkup(
      <PortalProvider user={subAdminUser}><Navbar variant="portal" /></PortalProvider>
    )
    expect(markup).not.toContain('Main navigation')
    expect(markup).not.toContain('eventguru home')
    expect(markup).toContain('Sign out')
    expect(markup).toContain('Profile')
    expect(markup).toContain('unread notifications')
    expect(markup).toContain('Open menu')
    // Sub-admin has no Chat shortcut in default variant; portal should include it if used
  })

  it('PortalSidebar for owner is not fixed, fills viewport height, and scrolls internally', () => {
    const markup = renderToStaticMarkup(
      <PortalProvider user={ownerUser}><PortalSidebar role="MASTER_ADMIN" /></PortalProvider>
    )
    expect(markup).not.toContain('fixed inset-y-0')
    expect(markup).toContain('h-full')
    expect(markup).toContain('overflow-y-auto')
  })

  it('PortalSidebar for sub-admin has correct restricted items', () => {
    const markup = renderToStaticMarkup(
      <PortalProvider user={subAdminUser}><PortalSidebar role="SUB_ADMIN" /></PortalProvider>
    )
    expect(markup).toContain('/sub-admin/dashboard')
    expect(markup).toContain('/sub-admin/schedule')
    expect(markup).toContain('/sub-admin/notifications')
    expect(markup).not.toContain('/sub-admin/chat')
    expect(markup).not.toContain('/sub-admin/payments')
    expect(markup).not.toContain('/sub-admin/receipts')
    expect(markup).not.toContain('/sub-admin/clients')
  })

  it('PortalLayout for owner wraps children in fixed h-dvh frame with scrollable content and no public header/footer', async () => {
    const { getSession } = await import('@/lib/session')
    vi.mocked(getSession).mockResolvedValue(ownerUser)
    const result = await PortalLayout({ role: 'MASTER_ADMIN', children: <div>Owner Content</div> })
    const markup = renderToStaticMarkup(result)
    // Fixed full-viewport frame
    expect(markup).toContain('flex h-dvh overflow-hidden')
    // Sidebar present
    expect(markup).toContain('Owner Portal')
    expect(markup).toContain('/owner/settings')
    // Utility header present, public header/footer absent
    expect(markup).not.toContain('Main navigation')
    expect(markup).not.toContain('eventguru home')
    expect(markup).not.toContain('E.L.A. Wedding')
    expect(markup).not.toContain('Bacolod City')
    // Scrollable content area with child
    expect(markup).toContain('overflow-y-auto')
    expect(markup).toContain('Owner Content')
  })

  it('PortalLayout for sub-admin wraps children in fixed frame', async () => {
    const { getSession } = await import('@/lib/session')
    vi.mocked(getSession).mockResolvedValue(subAdminUser)
    const result = await PortalLayout({ role: 'SUB_ADMIN', children: <div>Sub Content</div> })
    const markup = renderToStaticMarkup(result)
    expect(markup).toContain('flex h-dvh overflow-hidden')
    expect(markup).toContain('Sub-admin Portal')
    expect(markup).toContain('/sub-admin/dashboard')
    expect(markup).not.toContain('Main navigation')
    expect(markup).not.toContain('E.L.A. Wedding')
    expect(markup).toContain('Sub Content')
  })
})
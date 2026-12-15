'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ChevronDown, LogOut, Menu, MessageCircle, Shield, User, X } from 'lucide-react'
import { NotificationBell } from './NotificationBell'
import { Wordmark } from './Wordmark'
import { useSharedLiveUpdates } from './LiveUpdatesProvider'
import { useOptionalPortalUser, useStaffPortal } from './PortalProvider'
import { dashboardFor } from '@/lib/routes'

export interface AppUser {
  id: string
  email: string
  role: 'MASTER_ADMIN' | 'SUB_ADMIN' | 'CLIENT'
  firstName: string
  lastName: string
  mustChangePassword?: boolean
  isActive?: boolean
}

type NavLink = { href: string; label: string }
const publicLinks: NavLink[] = [
  { href: '/', label: 'Home' }, { href: '/packages', label: 'Packages' },
  { href: '/about', label: 'About Mr. E' }, { href: '/gallery', label: 'Gallery' }, { href: '/contact', label: 'Contact' },
]
const linksFor = (role: AppUser['role']): NavLink[] => role === 'CLIENT' ? [
  { href: '/client/dashboard', label: 'Dashboard' }, { href: '/client/bookings', label: 'My Bookings' },
  { href: '/packages', label: 'Packages' }, { href: '/client/custom-plan', label: 'Custom Plan' },
  { href: '/client/chat', label: 'Chat' }, { href: '/client/receipts', label: 'Receipts' },
] : role === 'SUB_ADMIN' ? [
  { href: '/sub-admin/dashboard', label: 'Dashboard' }, { href: '/sub-admin/schedule', label: 'Schedule' },
  { href: '/sub-admin/notifications', label: 'Notifications' },
] : [
  { href: '/owner/dashboard', label: 'Dashboard' }, { href: '/owner/bookings', label: 'Bookings' },
  { href: '/owner/calendar', label: 'Calendar' }, { href: '/owner/payments', label: 'Payments' },
  { href: '/owner/chat', label: 'Chat' }, { href: '/owner/receipts', label: 'Receipts' }, { href: '/owner/packages', label: 'Packages' },
  { href: '/owner/gallery', label: 'Gallery' }, { href: '/owner/venues', label: 'Venues' },
  { href: '/owner/clients', label: 'Clients' }, { href: '/owner/sub-admins', label: 'Sub-admins' },
  { href: '/owner/ratings', label: 'Ratings' }, { href: '/owner/inventory', label: 'Inventory' },
  { href: '/owner/preparation', label: 'Preparation' }, { href: '/owner/reports', label: 'Reports' },
  { href: '/owner/notifications', label: 'Notifications' }, { href: '/owner/settings', label: 'Settings' },
]

export type NavbarUser = Omit<AppUser, 'id'> & { id?: string }

export function Navbar({ user: userProp, variant = 'default' }: { user?: NavbarUser | null; variant?: 'default' | 'portal' }) {
  const portalUser = useOptionalPortalUser()
  // Explicit prop wins; otherwise fall back to the layout-provided session.
  const user = userProp === undefined ? portalUser : userProp
  const [mobileOpen, setMobileOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const moreRef = useRef<HTMLDivElement>(null)
  const moreButtonRef = useRef<HTMLButtonElement>(null)
  const mobileButtonRef = useRef<HTMLButtonElement>(null)
  const { notices, setNotices, notificationUnread, setNotificationUnread, chatUnread, refresh } = useSharedLiveUpdates(Boolean(user), user?.role !== 'SUB_ADMIN')
  const pathname = usePathname()
  const router = useRouter()
  const links = user ? linksFor(user.role) : publicLinks
  const visible = user?.role === 'MASTER_ADMIN' ? links.slice(0, 4) : links
  const more = user?.role === 'MASTER_ADMIN' ? links.slice(4) : []
  const home = user ? dashboardFor(user.role) : '/'
  const profile = user?.role === 'CLIENT' ? '/client/profile' : user?.role === 'MASTER_ADMIN' ? '/owner/settings' : '/sub-admin/profile'

  useEffect(() => { setMobileOpen(false); setMoreOpen(false) }, [pathname])

  useEffect(() => {
    if (!moreOpen) return
    const closeOutside = (event: PointerEvent) => {
      if (!moreRef.current?.contains(event.target as Node)) setMoreOpen(false)
    }
    const closeWithKeyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false)
        moreButtonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeWithKeyboard)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeWithKeyboard)
    }
  }, [moreOpen])

  useEffect(() => {
    if (!mobileOpen) return
    const closeWithKeyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false)
        mobileButtonRef.current?.focus()
      }
    }
    document.addEventListener('keydown', closeWithKeyboard)
    return () => document.removeEventListener('keydown', closeWithKeyboard)
  }, [mobileOpen])

  // Only inside the staff portal frame does the layout own the header.
  // On public pages staff keep the normal navbar.
  const staffPortal = useStaffPortal()
  if (variant === 'default' && staffPortal) {
    return null
  }

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
    router.refresh()
  }

  const navLink = (link: NavLink, mobile = false) => {
    const active = pathname === link.href || (link.href !== '/' && pathname.startsWith(`${link.href}/`))
    return (
      <Link
        key={link.href}
        href={link.href}
        aria-current={active ? 'page' : undefined}
        className={`${mobile ? 'flex min-h-11 w-full items-center px-3 py-2.5' : 'inline-flex min-h-11 items-center whitespace-nowrap px-2.5 py-2 text-sm'} rounded-xl font-medium transition-colors duration-200 ${active ? 'bg-[#E0FAFC] text-[#00798A]' : 'text-[#48484F] hover:bg-[#E0FAFC] hover:text-[#00798A]'}`}
      >
        {link.label}{link.label === 'Chat' && chatUnread > 0 && <span className="ml-1.5 rounded-full bg-[#C4001A] px-1.5 py-0.5 text-[10px] text-white" aria-label={`${chatUnread} unread chats`}>{chatUnread}</span>}
      </Link>
    )
  }

  return (
    <header className={`eg-navbar ${variant === 'portal' ? 'shrink-0 border-b border-[#E2DED7]' : 'sticky top-0'} z-40 bg-[#FBF8F3] text-[#1B1B1F] print:hidden`}>
      <div className={`mx-auto flex h-[80px] items-center gap-3 px-4 sm:px-6 lg:px-8 ${variant === 'portal' ? 'justify-end' : 'max-w-7xl justify-between'}`}>
        {variant === 'default' && <>
          <Link href={home} className="eg-navbar-brand flex min-h-11 shrink-0 items-center rounded-xl" aria-label="E.L.A. Wedding & Event Decors eventguru home">
            <Wordmark size="sm" aria-hidden="true" />
          </Link>
          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main navigation">
            {visible.map((link) => navLink(link))}
            {more.length > 0 && <div className="relative" ref={moreRef}>
              <button
                ref={moreButtonRef}
                type="button"
                onClick={() => setMoreOpen(!moreOpen)}
                className="flex min-h-11 items-center gap-1 rounded-xl px-3 py-2 text-sm font-medium text-[#48484F] transition-colors duration-200 hover:bg-[#E0FAFC] hover:text-[#00798A]"
                aria-expanded={moreOpen}
                aria-controls="owner-more-menu"
              >
                More <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${moreOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              {moreOpen && <div id="owner-more-menu" className="absolute right-0 top-12 grid w-52 gap-1 rounded-xl border border-[#E2DED7] bg-white p-2 shadow-2xl">{more.map((link) => navLink(link, true))}</div>}
            </div>}
          </nav>
        </>}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {user ? <>
            <span className="eg-notification"><NotificationBell role={user.role} notices={notices} unread={notificationUnread} setNotices={setNotices} setUnread={setNotificationUnread} refresh={refresh} /></span>
            {/* Chat shortcut hides below sm: at 375px four 44px controls plus the
              wordmark overflow the bar. Chat stays in the mobile menu. */}
            {user.role !== 'SUB_ADMIN' && <Link href={`${user.role === 'CLIENT' ? '/client' : '/owner'}/chat`} className="relative hidden h-11 w-11 sm:flex items-center justify-center rounded-xl text-[#48484F] transition-colors duration-200 hover:bg-[#E0FAFC] hover:text-[#00798A]" aria-label="Chat"><MessageCircle className="h-5 w-5" aria-hidden="true" />{chatUnread > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[#F7031F]" aria-hidden="true" />}</Link>}
            {profile && <Link href={profile} aria-label={`Profile: ${user.firstName}`} className={`${variant === 'portal' ? 'flex' : 'hidden sm:flex'} min-h-11 items-center gap-2 rounded-xl border border-[#E2DED7] bg-white px-3 py-2 text-xs font-semibold text-[#1B1B1F] transition-colors duration-200 hover:border-[#00798A]`} title={user.email}>{user.role === 'CLIENT' ? <User className="h-4 w-4 text-[#00798A]" aria-hidden="true" /> : <Shield className="h-4 w-4 text-[#00798A]" aria-hidden="true" />}<span className="max-w-20 truncate">{user.firstName}</span></Link>}
            <button type="button" onClick={logout} className="flex h-11 w-11 items-center justify-center rounded-xl text-[#48484F] transition-colors duration-200 hover:bg-[#FDE6E9] hover:text-[#C4001A]" aria-label="Sign out"><LogOut className="h-5 w-5" aria-hidden="true" /></button>
          </> : <div className="hidden items-center gap-2 sm:flex"><Link href="/login" className="inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-sm font-semibold text-[#1B1B1F] transition-colors duration-200 hover:bg-[#E0FAFC]">Log in</Link><Link href="/register" className="inline-flex min-h-11 items-center rounded-xl bg-[#00798A] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#006572]">Book now</Link></div>}
          <button
            ref={mobileButtonRef}
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#1B1B1F] transition-colors duration-200 hover:bg-[#E0FAFC] lg:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
          >
            {mobileOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
      </div>
      {mobileOpen && <nav id="mobile-navigation" className="eg-mobile-nav max-h-[calc(100vh-84px)] space-y-1 overflow-y-auto border-t border-[#E2DED7] bg-[#FBF8F3] px-4 py-4 shadow-2xl lg:hidden" aria-label="Mobile navigation">
        {links.map((link) => navLink(link, true))}
        {!user && <div className="flex gap-2 pt-3"><Link href="/login" className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-[#00798A] px-4 py-3 text-center font-semibold text-[#00798A]">Log in</Link><Link href="/register" className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-[#00798A] px-4 py-3 text-center font-semibold text-white">Book now</Link></div>}
        {user && <p className="border-t border-[#E2DED7] px-3 pt-4 text-xs text-[#55555D]">Signed in as {user.firstName} {user.lastName} · {user.role.replace('_', ' ')}</p>}
      </nav>}
      <div className="eg-tricolor-rule" aria-hidden="true" />
    </header>
  )
}

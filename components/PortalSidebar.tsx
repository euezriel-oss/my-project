'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, CalendarDays, CalendarCheck, CreditCard, MessageCircle, Receipt,
  Package, Images, MapPin, Users, UserCog, Star, Boxes, ClipboardList, BarChart3,
  Bell, Settings,
} from 'lucide-react'
import type { UserRole } from '@/lib/session'

type SidebarItem = {
  href: string
  label: string
  icon: typeof LayoutDashboard
  roles: UserRole[]
}

/**
 * Single source of truth for portal navigation. The top navbar keeps its own
 * compact link set; this sidebar is the full directory for the owner and the
 * sub-admin. Sub-admins only ever see their three existing destinations —
 * never chat, payments, receipts or client records.
 */
const ITEMS: SidebarItem[] = [
  { href: '/owner/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['MASTER_ADMIN'] },
  { href: '/owner/bookings', label: 'Bookings', icon: CalendarDays, roles: ['MASTER_ADMIN'] },
  { href: '/owner/calendar', label: 'Calendar', icon: CalendarCheck, roles: ['MASTER_ADMIN'] },
  { href: '/owner/payments', label: 'Payments', icon: CreditCard, roles: ['MASTER_ADMIN'] },
  { href: '/owner/chat', label: 'Chat', icon: MessageCircle, roles: ['MASTER_ADMIN'] },
  { href: '/owner/receipts', label: 'Receipts', icon: Receipt, roles: ['MASTER_ADMIN'] },
  { href: '/owner/packages', label: 'Packages', icon: Package, roles: ['MASTER_ADMIN'] },
  { href: '/owner/gallery', label: 'Gallery', icon: Images, roles: ['MASTER_ADMIN'] },
  { href: '/owner/venues', label: 'Venues', icon: MapPin, roles: ['MASTER_ADMIN'] },
  { href: '/owner/clients', label: 'Clients', icon: Users, roles: ['MASTER_ADMIN'] },
  { href: '/owner/sub-admins', label: 'Sub-admins', icon: UserCog, roles: ['MASTER_ADMIN'] },
  { href: '/owner/ratings', label: 'Ratings', icon: Star, roles: ['MASTER_ADMIN'] },
  { href: '/owner/inventory', label: 'Inventory', icon: Boxes, roles: ['MASTER_ADMIN'] },
  { href: '/owner/preparation', label: 'Preparation', icon: ClipboardList, roles: ['MASTER_ADMIN'] },
  { href: '/owner/reports', label: 'Reports', icon: BarChart3, roles: ['MASTER_ADMIN'] },
  { href: '/owner/notifications', label: 'Notifications', icon: Bell, roles: ['MASTER_ADMIN'] },
  { href: '/owner/settings', label: 'Settings', icon: Settings, roles: ['MASTER_ADMIN'] },
  { href: '/sub-admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['SUB_ADMIN'] },
  { href: '/sub-admin/schedule', label: 'Schedule', icon: CalendarCheck, roles: ['SUB_ADMIN'] },
  { href: '/sub-admin/notifications', label: 'Notifications', icon: Bell, roles: ['SUB_ADMIN'] },
]

export function PortalSidebar({ role }: { role: UserRole }) {
  const pathname = usePathname()
  const items = ITEMS.filter((item) => item.roles.includes(role))
  if (items.length === 0) return null

  return (
    <aside className="hidden lg:block lg:h-full lg:w-60 lg:shrink-0 border-r border-[#D9D0C4] bg-[#F7F3EC]">
      <nav aria-label="Portal navigation" className="flex h-full flex-col gap-1 overflow-y-auto px-3 py-6">
        <p className="px-3 pb-3 text-xs font-semibold uppercase tracking-wide text-[#7A4A2C]">
          {role === 'MASTER_ADMIN' ? 'Owner Portal' : 'Sub-admin Portal'}
        </p>
        {items.map((item) => {
          const Icon = item.icon
          const active = pathname === item.href || (item.href !== '/owner/dashboard' && item.href !== '/sub-admin/dashboard' && pathname.startsWith(`${item.href}/`))
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium transition-colors ${
                active ? 'bg-[#F0E6DA] text-[#7A4A2C]' : 'text-[#2A2622] hover:bg-[#F0E6DA] hover:text-[#7A4A2C]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0 text-[#7A4A2C]" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}

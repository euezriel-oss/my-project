'use client'

import { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { AppUser, Navbar } from './Navbar'
import { Footer } from './Footer'
import { usePortalUser } from './PortalProvider'

/**
 * Thin presentational shell. Authentication and the role check happen once in
 * the portal's server layout; the session arrives here through PortalProvider.
 */
export function PortalShell({ role, title, description, action, children, wide = false }: {
  role: AppUser['role']
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode | ((user: AppUser) => ReactNode)
  wide?: boolean
}) {
  const user = usePortalUser()
  if (user.role !== role) return null

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F3EC]">
      <Navbar user={user} />
      <main className={`mx-auto w-full flex-1 px-4 py-10 sm:px-6 sm:py-12 lg:px-8 ${wide ? 'max-w-[90rem]' : 'max-w-7xl'}`}>
        <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-bold text-2xl sm:text-3xl tracking-tight text-[#2A2622]">{title}</h1>
            {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A443C]">{description}</p>}
          </div>
          {action}
        </header>
        {typeof children === 'function' ? children(user) : children}
      </main>
      <Footer />
    </div>
  )
}

export function LoadingCard({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" data-loading-card className="flex min-h-48 items-center justify-center rounded-[2rem] border border-[#D9D0C4] bg-[#F7F3EC] p-8 text-sm leading-relaxed text-[#4A443C]">
      <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#7A4A2C]" aria-hidden="true" />
      {label}
    </div>
  )
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="rounded-[2rem] border border-dashed border-[#D9D0C4] bg-[#F7F3EC]/80 px-6 py-12 text-center">
      <h2 className="font-bold text-xl sm:text-2xl tracking-tight text-[#2A2622]">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#4A443C]">{message}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const isPositive = ['APPROVED', 'CONFIRMED', 'COMPLETED'].includes(status)
  const isPending = ['PENDING', 'PENDING_CONFIRMATION'].includes(status)
  const color = isPositive ? 'bg-[#F0E6DA] text-[#7A4A2C]' : isPending ? 'bg-[#D9D0C4] text-[#4A443C]' : 'bg-[#F5E9DF] text-[#7A4A2C]'
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide ${color}`}>
      {status === 'COMPLETED' ? 'Completed' : status.replaceAll('_', ' ')}
    </span>
  )
}

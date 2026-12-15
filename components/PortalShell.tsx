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

  return <div className="flex min-h-screen flex-col bg-background"><Navbar user={user} /><main className={`mx-auto w-full flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8 ${wide ? 'max-w-[90rem]' : 'max-w-7xl'}`}>
    <header className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h1 className="font-serif text-3xl font-bold text-charcoal sm:text-4xl">{title}</h1>{description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-secondary">{description}</p>}</div>{action}</header>
    {typeof children === 'function' ? children(user) : children}
  </main><Footer /></div>
}

export function LoadingCard({ label = 'Loading…' }: { label?: string }) {
  return <div role="status" data-loading-card className="flex min-h-48 items-center justify-center rounded-2xl border border-teal/10 bg-white p-8 text-sm text-text-secondary"><Loader2 className="mr-2 h-5 w-5 animate-spin text-teal" aria-hidden="true" />{label}</div>
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-teal/25 bg-white/60 px-6 py-12 text-center"><h2 className="font-serif text-2xl font-bold">{title}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-text-secondary">{message}</p>{action && <div className="mt-5">{action}</div>}</div>
}

export function StatusBadge({ status }: { status: string }) {
  const color = ['APPROVED', 'CONFIRMED'].includes(status) ? 'bg-emerald-100 text-emerald-800' : ['PENDING', 'PENDING_CONFIRMATION'].includes(status) ? 'bg-amber-100 text-amber-800' : status === 'COMPLETED' ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800'
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide ${color}`}>{status === 'COMPLETED' ? 'Completed' : status.replaceAll('_', ' ')}</span>
}

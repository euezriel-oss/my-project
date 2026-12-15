'use client'

import Link from 'next/link'
import { PortalShell } from '@/components/PortalShell'
import { usePortalUser } from '@/components/PortalProvider'
import { User } from 'lucide-react'

export default function SubAdminProfilePage() {
  const user = usePortalUser()

  return (
    <PortalShell role="SUB_ADMIN" title="Profile" description="Your account details">
      <div className="rounded-xl border border-border bg-white p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal/10">
            <User className="h-6 w-6 text-teal" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-charcoal">
              {user.firstName} {user.lastName}
            </h2>
            <p className="text-sm text-text-secondary">{user.email}</p>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-text-secondary">Role</dt>
            <dd className="mt-1 text-sm text-charcoal">Sub-admin</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-text-secondary">Email</dt>
            <dd className="mt-1 text-sm text-charcoal">{user.email}</dd>
          </div>
        </dl>

        <div className="mt-8 border-t border-border pt-6">
          <Link
            href="/change-password"
            className="inline-flex min-h-11 items-center rounded-xl bg-teal px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal/90"
          >
            Change password
          </Link>
        </div>
      </div>
    </PortalShell>
  )
}
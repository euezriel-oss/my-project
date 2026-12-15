'use client'

import Link from 'next/link'
import { MapPin, Phone } from 'lucide-react'
import { Wordmark } from './Wordmark'
import { useStaffPortal } from './PortalProvider'

const footerLinks = [
  { name: 'Packages', href: '/packages' },
  { name: 'Gallery', href: '/gallery' },
  { name: 'About Mr. E', href: '/about' },
  { name: 'Contact', href: '/contact' },
]

export function Footer() {
  // Only inside the staff portal frame is the footer hidden.
  // On public pages staff keep the normal footer.
  const staffPortal = useStaffPortal()
  if (staffPortal) {
    return null
  }
  return (
    <footer className="mt-auto border-t border-border bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.5fr)] md:items-start">
          <div className="space-y-3">
            <Wordmark size="sm" />
            <p className="max-w-md text-sm leading-relaxed text-ink-secondary">
              Personally coordinated weddings and milestone events, beautifully styled by Mr. E in Bacolod City.
            </p>
          </div>

          <nav aria-label="Footer navigation">
            <h2 className="mb-3 font-sans text-sm font-semibold text-ink">Explore</h2>
            <ul className="grid grid-cols-2 gap-2 text-sm md:grid-cols-1">
              {footerLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-ink-secondary transition-colors hover:text-teal">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <address className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm not-italic text-ink-secondary md:justify-end">
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
              Bacolod City, Philippines
            </span>
            <span aria-hidden="true">·</span>
            <a href="tel:09771862707" className="inline-flex min-h-11 items-center gap-2 transition-colors hover:text-teal">
              <Phone className="h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
              0977 186 2707
            </a>
          </address>
        </div>

        <p className="mt-8 border-t border-border pt-5 text-xs text-ink-secondary">
          © {new Date().getFullYear()} eventguru — E.L.A. Wedding &amp; Event Decors. All rights reserved.
        </p>
      </div>
    </footer>
  )
}

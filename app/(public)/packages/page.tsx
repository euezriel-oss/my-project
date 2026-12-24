import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { getSettings } from '@/lib/settings'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { PackageGrid } from './PackageGrid'

export const metadata = {
  title: 'Signature Event Packages',
  description: 'Explore customizable wedding and event coordination and styling packages by Mr. E in Bacolod City.',
  openGraph: {
    title: 'Signature Event Packages',
    description: 'Choose a starting point, then shape the styling and details around your celebration with Mr. E.',
    images: ['/images/gallery/long-banquet-table-tall-florals-candelabra.jpg'],
  },
}

export default async function PackagesPage() {
  const [packages, settings, user] = await Promise.all([
    prisma.eventPackage.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } }),
    getSettings(),
    getSession(),
  ])
  const showPrices = settings.showPackagePrices || user?.role === 'MASTER_ADMIN'
  const publicPackages = packages.map((pkg) => ({ ...pkg, basePrice: showPrices ? pkg.basePrice : null }))

  return (
    <div className="eg-landing flex flex-1 flex-col">
      <a href="#main-content" className="eg-skip-link">Skip to main content</a>

      <main id="main-content" className="flex-1" tabIndex={-1}>
        {/* Section 1: Packages intro — one screen */}
        <section className="eg-section" aria-labelledby="packages-title">
          <div className="eg-container">
            <div className="eg-section-intro">
              <div>
                <h1 id="packages-title" className="mb-2 tracking-tight">
                  Signature event packages
                </h1>
                <p className="eg-section-copy">
                  Each package provides a starting guest count and can be customized with additional guests and bespoke styling add-ons. Mr. E coordinates one celebration per day so your date receives his full attention.
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="border-t border-[#D9D0C4]" aria-hidden="true" />

        {/* Section 2: Package grid */}
        <section className="eg-section--surface" aria-labelledby="packages-grid-title">
          <div className="eg-container">
            {packages.length === 0 ? (
              <div className="text-center py-24">
                <h2 className="mb-4 tracking-tight">The collection is being updated</h2>
                <p className="eg-section-copy">Please contact Mr. E to discuss a package for your celebration.</p>
                <Link href="/contact" className="eg-button eg-button--solid mt-6 inline-block">
                  Contact Mr. E
                </Link>
              </div>
            ) : (
              <PackageGrid packages={publicPackages} showPrices={Boolean(showPrices)} showFlyers={settings.showPackageFlyers} />
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

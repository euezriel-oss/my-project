import { cache } from 'react'
import Link from 'next/link'
import { EditorialImage } from '@/components/EditorialImage'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ArrowLeft, Check, Lock, MessageCircle } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { getSettings } from '@/lib/settings'
import { packageCoverPhotos, packageFlyerUrls, packageInclusions } from '@/lib/package-content'
import { BookingRequestForm } from '@/components/BookingRequestForm'
import { PackageFlyer } from './PackageFlyer'

const loadPackage = cache((id: string) =>
  prisma.eventPackage.findFirst({ where: { id, isActive: true } }),
)

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const pkg = await loadPackage(id)
  if (!pkg) return { title: 'Package not found' }
  return {
    title: `${pkg.name} Package`,
    description: `Customize the ${pkg.name} package with Mr. E — coordination and styling for your wedding or milestone event.`,
    openGraph: {
      title: `${pkg.name} Package`,
      description: `Customize the ${pkg.name} package with Mr. E.`,
      images: [pkg.photoUrl || packageCoverPhotos[pkg.name] || '/images/gallery/long-banquet-table-tall-florals-candelabra.jpg'],
    },
  }
}

export default async function PackageDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [pkg, settings, user] = await Promise.all([loadPackage(id), getSettings(), getSession()])
  if (!pkg) notFound()

  const showPrices = settings.showPackagePrices || user?.role === 'MASTER_ADMIN'
  const inclusions = packageInclusions(pkg.inclusions)
  const coverPhoto = pkg.photoUrl || packageCoverPhotos[pkg.name] || null
  const flyerUrl = packageFlyerUrls[pkg.name]
  const isClient = user?.role === 'CLIENT'

  return (
    <main className="flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
      <Link
        href="/packages"
        className="mb-6 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#D9D0C4] px-4 py-2.5 text-sm font-semibold text-[#2A2622] transition-colors hover:bg-[#F0E6DA] hover:text-[#7A4A2C]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />Back to all packages
      </Link>

      {coverPhoto && (
        <div className="mb-10 relative overflow-hidden rounded-[2rem] bg-[#F7F3EC]">
          <EditorialImage
            src={coverPhoto}
            alt={(pkg.photoUrl && pkg.photoAlt) || `${pkg.name} event styling by Mr. E`}
            fill
            priority
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 75vw, 1200px"
          />
        </div>
      )}

      <section className="mx-auto max-w-3xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-[#F0E6DA] px-3 py-1 text-xs font-semibold text-[#7A4A2C]">{pkg.eventType}</span>
          <span className="text-sm text-[#4A443C]">Base: {pkg.baseGuestCount} guests</span>
        </div>

        <h1 className="mt-2 font-bold text-3xl sm:text-4xl tracking-tight text-[#2A2622]">{pkg.name} Package</h1>

        {settings.showPackageFlyers && flyerUrl && <PackageFlyer packageName={pkg.name} url={flyerUrl} />}

        {!user && (
          <Link
            href={`/login?redirect=${encodeURIComponent(`/packages/${pkg.id}`)}`}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D9D0C4] px-4 py-2.5 text-sm font-semibold text-[#2A2622] transition-colors hover:bg-[#F0E6DA] hover:text-[#7A4A2C]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />Sign in to inquire
          </Link>
        )}

        {user && !isClient && (
          <div className="mt-6 rounded-xl border border-[#D9D0C4] bg-[#F7F3EC] p-6 text-center">
            <h3 className="font-bold text-lg text-[#2A2622]">Booking requests use a client account</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#4A443C]">
              You are signed in as {user.role === 'SUB_ADMIN' ? 'a sub-admin' : 'the master admin'}. Log in with a
              client account to request this package date.
            </p>
          </div>
        )}

        <div className="mt-6 flex items-baseline gap-2">
          {showPrices && pkg.basePrice !== null ? (
            <>
              <span className="font-bold text-3xl sm:text-4xl text-[#7A4A2C]">₱{pkg.basePrice.toLocaleString()}</span>
              <span className="ml-1 text-xs font-medium text-[#665E55]">/ {pkg.baseGuestCount} guests</span>
            </>
          ) : (
            <>
              <span className="flex items-center gap-2 rounded-xl border border-[#D9D0C4] px-4 py-2.5 text-sm font-medium italic text-[#665E55]">
                <Lock className="h-4 w-4" aria-hidden="true" />Price shared personally by Mr. E
              </span>
            </>
          )}
        </div>

        <div className="mt-8 border-t border-[#D9D0C4] pt-8">
          <h2 className="mb-4 font-bold text-xl tracking-tight text-[#2A2622]">Package inclusions</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {inclusions.map((inclusion, index) => (
              <div key={`${inclusion}-${index}`} className="flex items-start text-sm text-[#4A443C] leading-relaxed">
                <Check className="mr-2 mt-1 h-4 w-4 shrink-0 text-[#7A4A2C]" aria-hidden="true" />
                <span className={inclusion.includes('[PLACEHOLDER]') ? 'italic text-[#665E55]' : ''}>
                  {inclusion.replace('[PLACEHOLDER]', '')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="mb-6 font-bold text-2xl sm:text-3xl tracking-tight text-[#2A2622]">
          Choose your date &amp; request this package
        </h2>
        <p className="mb-8 mt-2 max-w-2xl text-sm leading-relaxed text-[#4A443C]">
          Pick an open date on the calendar, tell us about your celebration, and accept the cancellation agreement. Mr. E
          reviews every request personally and confirms the agreed total with you before any payment.
        </p>
        {isClient ? (
          <BookingRequestForm mode="PACKAGE" pkg={{ ...pkg, basePrice: showPrices ? pkg.basePrice : null }} />
        ) : user ? (
          <div className="rounded-xl border border-[#D9D0C4] bg-[#F7F3EC] p-8 text-center">
            <h3 className="font-bold text-lg text-[#2A2622]">Booking requests use a client account</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#4A443C]">
              You are signed in as {user.role === 'SUB_ADMIN' ? 'a sub-admin' : 'the master admin'}. Log in with a client
              account to request this package date.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-[#D9D0C4] bg-[#F7F3EC] p-8 text-center">
            <h3 className="font-bold text-lg text-[#2A2622]">Sign in to request this date</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#4A443C]">
              Create a free client account so Mr. E can follow up on your request and keep your planning in one place.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href={`/login?redirect=/packages/${pkg.id}`}
                className="eg-button eg-button--solid inline-flex min-h-[48px] items-center justify-center px-6 py-3 text-sm font-semibold"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="eg-button eg-button--outline inline-flex min-h-[48px] items-center justify-center px-6 py-3 text-sm font-semibold"
              >
                Create account
              </Link>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}

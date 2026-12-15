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
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Link href="/packages" className="mb-6 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-teal">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />Back to all packages
      </Link>

      {coverPhoto && (
        <div className="relative mb-8 aspect-video overflow-hidden rounded-2xl bg-gray-100">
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

      <section className="rounded-2xl border border-teal/10 bg-white p-6 shadow-soft sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-teal/10 px-3 py-1 text-xs font-semibold text-teal">{pkg.eventType}</span>
          <span className="text-xs text-text-secondary">Base: {pkg.baseGuestCount} guests</span>
        </div>
        <h1 className="mt-3 font-serif text-3xl font-bold sm:text-4xl">{pkg.name} Package</h1>

        {settings.showPackageFlyers && flyerUrl && <PackageFlyer packageName={pkg.name} url={flyerUrl} />}

        {(!user || isClient) && (
          <Link
            href={user ? '/client/chat?inquiry=1' : `/login?redirect=${encodeURIComponent(`/packages/${pkg.id}`)}`}
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-teal/25 px-4 py-2.5 text-sm font-semibold text-teal transition-colors hover:bg-teal/5"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />Chat with Mr. E
          </Link>
        )}

        <div className="mt-4 flex items-center gap-2 font-serif text-3xl font-bold text-teal">
          {showPrices && pkg.basePrice !== null ? (
            <>
              ₱{pkg.basePrice.toLocaleString()}
              <span className="text-xs font-medium text-text-secondary">/ {pkg.baseGuestCount} guests</span>
            </>
          ) : (
            <span className="flex items-center gap-2 text-base font-medium italic text-text-secondary">
              <Lock className="h-4 w-4" aria-hidden="true" />Price shared personally by Mr. E
            </span>
          )}
        </div>

        <div className="mt-6 border-t border-teal/10 pt-6">
          <h2 className="mb-4 font-serif text-xl font-semibold">Package inclusions</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {inclusions.map((inclusion, index) => (
              <div key={`${inclusion}-${index}`} className="flex items-start text-sm">
                <Check className="mr-2 mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden="true" />
                <span className={inclusion.includes('[PLACEHOLDER]') ? 'italic text-text-secondary' : ''}>{inclusion.replace('[PLACEHOLDER]', '')}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-bold sm:text-3xl">Choose your date &amp; request this package</h2>
        <p className="mb-6 mt-2 max-w-2xl text-sm leading-relaxed text-text-secondary">
          Pick an open date on the calendar, tell us about your celebration, and accept the cancellation agreement. Mr. E reviews every request personally and confirms the agreed total with you before any payment.
        </p>
        {isClient ? (
          <BookingRequestForm mode="PACKAGE" pkg={{ ...pkg, basePrice: showPrices ? pkg.basePrice : null }} />
        ) : user ? (
          <div className="rounded-2xl border border-dashed border-teal/30 bg-white/70 p-8 text-center">
            <h3 className="font-serif text-xl font-bold">Booking requests use a client account</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-text-secondary">
              You are signed in as {user.role === 'SUB_ADMIN' ? 'a sub-admin' : 'the master admin'}. Log in with a client account to request this package date.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-teal/30 bg-white/70 p-8 text-center">
            <h3 className="font-serif text-xl font-bold">Sign in to request this date</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-text-secondary">
              Create a free client account so Mr. E can follow up on your request and keep your planning in one place.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link href={`/login?redirect=/packages/${pkg.id}`} className="rounded-xl bg-teal px-6 py-3 text-sm font-semibold text-white">Log in</Link>
              <Link href="/register" className="rounded-xl border border-teal px-6 py-3 text-sm font-semibold text-teal">Create account</Link>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}

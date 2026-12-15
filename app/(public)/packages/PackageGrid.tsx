import { EditorialImage } from '@/components/EditorialImage'
import Link from 'next/link'
import { ArrowRight, Check, Crown, Heart, Image as ImageIcon, Sparkles } from 'lucide-react'
import { packageCoverPhotos, packageDescription, packageFlyerUrls, packageInclusions, type PublicPackage } from '@/lib/package-content'

function PackageIcon({ name }: { name: string }) {
  const className = 'h-5 w-5 text-teal'
  if (name.toLowerCase() === 'brilliance') return <Crown className={className} aria-hidden="true" />
  if (name.toLowerCase() === 'sparkle' || name.toLowerCase() === 'radiance') return <Sparkles className={className} aria-hidden="true" />
  return <Heart className={className} aria-hidden="true" />
}

export function PackageGrid({ packages, showPrices, showFlyers }: { packages: PublicPackage[]; showPrices: boolean; showFlyers: boolean }) {
  if (packages.length === 0) {
    return (
      <div className="rounded-2xl border border-teal/15 bg-white px-6 py-16 text-center">
        <h2 className="font-serif text-2xl font-bold text-charcoal">The collection is being updated</h2>
        <p className="mt-3 text-text-secondary">Please contact Mr. E to discuss a package for your celebration.</p>
        <Link href="/contact" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-teal px-6 py-3 text-sm font-semibold text-white">Contact Mr. E</Link>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-4">
      {packages.map((pkg) => {
        const inclusions = packageInclusions(pkg.inclusions)
        const coverPhoto = pkg.photoUrl || packageCoverPhotos[pkg.name] || null
        const flyerUrl = packageFlyerUrls[pkg.name]
        const imageUrl = showFlyers && flyerUrl ? flyerUrl : coverPhoto

        return (
          <article key={pkg.id} className="relative flex flex-col overflow-hidden rounded-2xl border border-teal/10 bg-white shadow-soft transition-shadow hover:shadow-soft-hover">
            <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
              {imageUrl ? (
                <EditorialImage
                  src={imageUrl}
                  alt={showFlyers && flyerUrl ? `${pkg.name} package flyer` : (pkg.photoUrl && pkg.photoAlt) || `${pkg.name} event styling`}
                  fill
                  className="object-cover transition-transform duration-700 hover:scale-105"
                  sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 25vw"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-teal-50 to-sage-50">
                  <ImageIcon className="h-12 w-12 text-teal/30" aria-hidden="true" />
                </div>
              )}
              {showFlyers && flyerUrl && coverPhoto && (
                <div className="absolute bottom-3 right-3 h-24 w-32 overflow-hidden rounded-xl shadow-lg ring-2 ring-white sm:h-28 sm:w-40">
                  <EditorialImage src={coverPhoto} alt={`${pkg.name} styling detail`} fill className="object-cover" sizes="160px" />
                </div>
              )}
            </div>

            <div className="flex flex-1 flex-col space-y-4 p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full bg-teal/10 px-2.5 py-1 text-xs font-semibold text-teal">{pkg.eventType}</span>
                  <PackageIcon name={pkg.name} />
                </div>
                <h2 className="font-serif text-2xl font-bold text-charcoal">{pkg.name}</h2>
                <p className="text-sm leading-relaxed text-text-secondary">{packageDescription(pkg.name)}</p>
                <div className="pt-2">
                  {showPrices && pkg.basePrice !== null ? (
                    <><span className="font-serif text-3xl font-bold text-teal">₱{pkg.basePrice.toLocaleString()}</span><span className="ml-1 text-xs text-text-secondary">/ {pkg.baseGuestCount} guests</span></>
                  ) : (
                    <span className="text-sm font-medium italic text-text-secondary">Price on inquiry</span>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal">Key inclusions</h3>
                <ul className="space-y-2.5">
                  {inclusions.slice(0, 7).map((inclusion, inclusionIndex) => (
                    <li key={`${inclusion}-${inclusionIndex}`} className="flex items-start text-sm leading-relaxed text-ink">
                      <Check className="mr-2 mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden="true" />
                      <span className={inclusion.includes('[PLACEHOLDER]') ? 'italic text-text-secondary' : ''}>{inclusion.replace('[PLACEHOLDER]', '')}</span>
                    </li>
                  ))}
                  {inclusions.length > 7 && <li className="pl-6 text-xs font-medium text-teal">+ {inclusions.length - 7} more inclusions</li>}
                </ul>
              </div>

              <div className="mt-auto border-t border-gray-100 pt-4">
                <Link href={`/packages/${pkg.id}`} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-teal px-4 py-3 text-sm font-semibold text-white shadow-soft transition-colors hover:bg-teal/90">
                  <span>Customize package</span><ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

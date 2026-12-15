import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, CalendarCheck2, CheckCircle2, HeartHandshake, MapPin, Package, Phone, Sparkles } from 'lucide-react'
import { getSession } from '@/lib/session'
import { dashboardFor } from '@/lib/routes'
import { PublicRatings } from '@/components/PublicRatings'
import { EditorialImage } from '@/components/EditorialImage'
import { galleryImages } from '@/lib/gallery'
import { HeroSection } from './HeroSection'

export const metadata = {
  description: 'Personally coordinated weddings and milestone events, beautifully styled by Mr. E in Bacolod City.',
  openGraph: {
    title: 'E.L.A. Wedding & Event Decors',
    description: 'Personally coordinated weddings and milestone events, beautifully styled by Mr. E in Bacolod City.',
    images: ['/images/gallery/couple-on-floral-stage-light-beams.jpg'],
  },
}

export default async function Home() {
  // Signed-in visitors go straight to their portal; no loading flash.
  const user = await getSession()
  if (user) redirect(dashboardFor(user.role))

  return (
    <div className="eg-landing flex flex-1 flex-col">
      <a href="#main-content" className="eg-skip-link">Skip to main content</a>

      <main id="main-content" className="flex-1" tabIndex={-1}>
        <HeroSection />

        <div className="border-t border-border" aria-hidden="true" />

        <section className="eg-services" aria-labelledby="services-title">
          <div className="eg-container">
            <div className="eg-section-intro">
              <h2 id="services-title" className="eg-section-title">One celebration. Every detail personally handled.</h2>
              <p className="eg-section-copy">
                From intimate civil ceremonies to grand church celebrations, Mr. E brings coordination and styling together so you can focus on celebrating.
              </p>
            </div>

            <div className="eg-service-grid">
              <article className="eg-service eg-service--coordination">
                <span className="eg-service-icon" aria-hidden="true"><CalendarCheck2 /></span>
                <div>
                  <h3>Coordination that lets you celebrate</h3>
                  <p>Every vendor, timeline, and detail is orchestrated with care, from the first plan through the celebration itself.</p>
                  <p className="eg-service-note">Weddings, debuts, and milestone events in Bacolod City.</p>
                </div>
              </article>

              <article className="eg-service eg-service--styling">
                <span className="eg-service-icon" aria-hidden="true"><Sparkles /></span>
                <div>
                  <h3>Styling that feels like you</h3>
                  <p>Personalized decor and design reflect your vision and personality, rather than a one-size-fits-all celebration.</p>
                  <p className="eg-service-note">Thoughtful styling for intimate gatherings and grand celebrations.</p>
                </div>
              </article>

              <article className="eg-service eg-service--personal">
                <span className="eg-service-icon" aria-hidden="true"><HeartHandshake /></span>
                <div>
                  <h3>Mr. E stays personally involved</h3>
                  <p>Changes, adjustments, and the details that matter to you are handled directly with Mr. E. Packages are built around your guest count, with the details discussed personally.</p>
                  <p className="eg-service-note"><CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" /> Personal planning and coordination, with a celebration that feels entirely yours.</p>
                </div>
              </article>
            </div>

            <dl className="eg-proof-strip" aria-label="eventguru service facts">
              <div><dt>Signature packages</dt><dd><Package className="h-4 w-4" aria-hidden="true" /> 4 tiers</dd></div>
              <div><dt>One event per day</dt><dd><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Fully reserved for you</dd></div>
              <div><dt>Where we work</dt><dd><MapPin className="h-4 w-4" aria-hidden="true" /> Bacolod City &amp; Negros Occidental</dd></div>
            </dl>
          </div>
        </section>

        <div className="border-t border-border" aria-hidden="true" />

        <section className="eg-gallery-preview" aria-labelledby="gallery-preview-title">
          <div className="eg-container">
            <div className="eg-section-intro">
              <h2 id="gallery-preview-title" className="eg-section-title">Real celebrations, styled by Mr. E.</h2>
              <p className="eg-section-copy">
                A glimpse of recent weddings and milestone events across Bacolod City and Negros Occidental — each one designed around the people celebrating.
              </p>
            </div>

            <div className="eg-gallery-grid">
              {['couple-on-floral-stage-light-beams.jpg', 'white-floral-arch-red-carpet-aisle.jpg', 'long-banquet-table-tall-florals-portrait.jpg'].map((file, index) => {
                const image = galleryImages.find((img) => img.file === file)
                if (!image) return null
                return (
                  <Link
                    key={image.id}
                    href="/gallery"
                    className={`eg-gallery-tile eg-gallery-tile--${index + 1}`}
                    aria-label={`View ${image.title} in the styling gallery`}
                  >
                    <EditorialImage
                      src={`/images/gallery/${image.file}`}
                      alt={image.alt}
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="eg-gallery-tile-img"
                    />
                    <span className="eg-gallery-tile-caption">{image.title}</span>
                  </Link>
                )
              })}
            </div>

            <div className="eg-gallery-more">
              <Link href="/gallery" className="eg-button eg-button--light-secondary">
                Browse the full gallery <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <div className="eg-ratings-slot">
          <div className="border-t border-border" aria-hidden="true" />
          <PublicRatings />
        </div>

        <div className="border-t border-border" aria-hidden="true" />

        <section className="eg-final-section" aria-labelledby="final-cta-title">
          <div className="eg-container">
            <div className="eg-final-cta">
              <div>
                <h2 id="final-cta-title" className="eg-section-title">Ready to plan your celebration?</h2>
                <p>Explore the packages, create an account to book, or talk directly with Mr. E about your vision.</p>
              </div>
              <div className="eg-final-actions">
                <Link href="/register" className="eg-button eg-button--primary">Create an account &amp; book</Link>
                <a href="tel:09771862707" className="eg-button eg-button--light-secondary"><Phone className="h-5 w-5" aria-hidden="true" /> Call: 0977 186 2707</a>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

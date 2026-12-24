import Link from 'next/link'
import { ArrowRight, Sparkles, Heart } from 'lucide-react'
import { GalleryBrowser } from './GalleryBrowser'

export const metadata = {
  title: 'Styling Gallery',
  description: 'Browse real wedding and event styling by Mr. E — floral arches, reception tables, ceremony stages, and milestone celebrations.',
  openGraph: {
    title: 'Styling Gallery',
    description: 'Real weddings and milestone events styled by Mr. E in Bacolod City.',
    images: ['/images/gallery/white-floral-arch-red-carpet-aisle.jpg'],
  },
}

export default function GalleryPage() {
  return (
    <div className="eg-landing flex flex-1 flex-col">
      <a href="#main-content" className="eg-skip-link">Skip to main content</a>

      <main id="main-content" className="flex-1" tabIndex={-1}>
        {/* Section 1: Gallery intro — one screen */}
        <section className="eg-section" aria-labelledby="gallery-title">
          <div className="eg-container">
            <div className="eg-section-intro">
              <div>
                <span className="inline-flex items-center rounded-full bg-[#F0E6DA] px-3 py-1 text-xs font-semibold text-[#7A4A2C]">
                  Styling Gallery
                </span>
                <h1 id="gallery-title" className="mt-2 tracking-tight">
                  Our work, in real photographs
                </h1>
                <p className="eg-section-copy">
                  Every celebration tells a story. Browse weddings, milestone events, and custom styling — each crafted with the personal touch that defines EVENTGURU.
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="border-t border-[#D9D0C4]" aria-hidden="true" />

        {/* Section 2: Gallery browser */}
        <section className="eg-section--surface" aria-labelledby="gallery-browser-title">
          <div className="eg-container">
            <GalleryBrowser />
          </div>
        </section>

        <div className="border-t border-[#D9D0C4]" aria-hidden="true" />

        {/* Section 3: Final CTA */}
        <section className="eg-final-section" aria-labelledby="final-cta-title">
          <div className="eg-container">
            <div className="eg-final-cta">
              <div>
                <h2 id="final-cta-title" className="eg-section-title">Ready to create your own story?</h2>
                <p>Let&apos;s bring your vision to life. Schedule a consultation with Mr. E to discuss your dream celebration.</p>
              </div>
              <div className="eg-final-actions">
                <Link href="/packages" className="eg-button eg-button--solid">
                  Explore packages <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </Link>
                <Link href="/contact" className="eg-button eg-button--outline">
                  <Heart className="h-4 w-4" aria-hidden="true" />
                  <span>Book a consultation</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

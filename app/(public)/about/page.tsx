import Link from 'next/link'
import { EditorialImage } from '@/components/EditorialImage'
import { Sparkles, Heart, Award, Users, Calendar, MapPin, Shield } from 'lucide-react'

export const metadata = {
  title: 'About Mr. E',
  description: 'Meet Edson Lumajen Azuelo, the coordinator and stylist personally behind every eventguru celebration in Bacolod City.',
  openGraph: {
    title: 'About Mr. E',
    description: 'Personal wedding coordination and bespoke event styling by Edson Lumajen Azuelo in Bacolod City.',
    images: ['/images/gallery/long-banquet-table-tall-florals-candelabra.jpg'],
  },
}

export default function AboutPage() {
  return (
    <main className="flex-1">
      {/* Hero Section */}
      <section className="relative overflow-hidden px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
        <div className="absolute inset-0 bg-gradient-to-br from-teal/5 via-white to-sage/5" />

        <div className="relative mx-auto max-w-7xl">
          <div className="space-y-6 text-center">
            <span className="inline-flex items-center rounded-full bg-teal/10 px-4 py-1.5 text-sm font-semibold text-teal">
              Our Story
            </span>
            <h1 className="font-serif text-4xl font-bold leading-tight text-charcoal sm:text-5xl lg:text-6xl">
              Founded by <span className="text-teal">Mr. E</span> — Edson Lumajen Azuelo
            </h1>
            <p className="mx-auto max-w-3xl text-lg leading-relaxed text-ink-secondary sm:text-xl">
              Where every celebration begins with a personal touch. We don&apos;t just coordinate events — we craft experiences
              that reflect your unique story, handled with the care and precision of someone who treats every detail as their own.
            </p>
            <div className="flex flex-col items-center justify-center gap-4 pt-4 sm:flex-row">
              <Link
                href="/packages"
                className="flex w-full items-center justify-center space-x-2 rounded-xl bg-teal px-8 py-3.5 text-sm font-semibold text-white shadow-soft transition-all hover:bg-teal/90 sm:w-auto"
              >
                <Sparkles className="h-4 w-4" />
                <span>Explore Packages</span>
              </Link>
              <Link
                href="/contact"
                className="flex w-full items-center justify-center space-x-2 rounded-xl border-2 border-teal px-8 py-3.5 text-sm font-semibold text-teal transition-all hover:bg-teal/5 sm:w-auto"
              >
                <Calendar className="h-4 w-4" />
                <span>Book a Consultation</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Values */}
      <section className="bg-white px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 lg:gap-12">
            <div className="space-y-8 lg:col-span-2">
              <div>
                <h2 className="mb-4 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
                  The <span className="text-teal">Personal Touch</span> in Every Event
                </h2>
                <p className="mb-6 leading-relaxed text-ink-secondary">
                  Founded and personally styled by <strong className="text-charcoal">Edson Lumajen Azuelo (Mr. E)</strong>,
                  EVENTGURU was born from a simple belief: every celebration deserves to be handled with genuine care,
                  not just professional efficiency.
                </p>
                <p className="mb-6 leading-relaxed text-ink-secondary">
                  From intimate civil ceremonies to grand church weddings and milestone celebrations, Mr. E works closely
                  with each celebrant — listening to your vision, understanding your story, and translating it into a
                  seamless experience where you can rest easy knowing everything is handled with care.
                </p>
                <p className="leading-relaxed text-ink-secondary">
                  We coordinate weddings, catering, styling, and milestone events across Bacolod City and beyond.
                  Whether you&apos;re planning a romantic garden ceremony or a lavish hotel reception, our signature packages
                  and fully customizable options ensure your day is exactly as you imagined — or better.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="space-y-3 rounded-2xl border border-teal/10 bg-background p-6">
                  <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal/10">
                      <Heart className="h-6 w-6 text-teal" />
                    </div>
                    <h3 className="font-serif text-xl font-bold text-charcoal">Passion-Driven</h3>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    Every event is a labor of love. Mr. E&apos;s passion for designing and decorating shines through in every detail.
                  </p>
                </div>

                <div className="space-y-3 rounded-2xl border border-teal/10 bg-background p-6">
                  <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal/10">
                      <Shield className="h-6 w-6 text-teal" />
                    </div>
                    <h3 className="font-serif text-xl font-bold text-charcoal">Personal Accountability</h3>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    You work directly with Mr. E — no handoffs to junior coordinators. Your vision stays intact from consultation to celebration.
                  </p>
                </div>

                <div className="space-y-3 rounded-2xl border border-teal/10 bg-background p-6">
                  <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal/10">
                      <Sparkles className="h-6 w-6 text-teal" />
                    </div>
                    <h3 className="font-serif text-xl font-bold text-charcoal">Bespoke Styling</h3>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    No cookie-cutter templates. Floral designs, staging, lighting, and themes are custom-crafted for each event.
                  </p>
                </div>

                <div className="space-y-3 rounded-2xl border border-teal/10 bg-background p-6">
                  <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal/10">
                      <Users className="h-6 w-6 text-teal" />
                    </div>
                    <h3 className="font-serif text-xl font-bold text-charcoal">End-to-End Coordination</h3>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    From venue sourcing and vendor management to day-of execution — we handle it all so you don&apos;t have to.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-6 rounded-2xl border border-teal/20 bg-gradient-to-br from-teal-50 via-white to-sage-50 p-6 sm:p-8">
                <div className="flex items-center space-x-3">
                  <Award className="h-7 w-7 text-teal" />
                  <h3 className="font-serif text-2xl font-bold text-charcoal">Our Promise</h3>
                </div>
                <blockquote className="border-l-4 border-teal pl-4 text-base italic leading-relaxed text-ink sm:text-lg">
                  &ldquo;My passion is designing and decorating. I work closely with each celebrant so you can rest easy,
                  knowing everything is handled with care.&rdquo;
                </blockquote>
                <cite className="block text-right text-sm font-semibold text-teal">
                  — Edson Lumajen Azuelo (Mr. E)
                </cite>
              </div>

              <div className="rounded-2xl border border-teal/10 bg-background p-6">
                <h3 className="font-serif text-xl font-bold text-charcoal">What you can expect</h3>
                <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink-secondary">
                  <li>Four signature packages, each customizable around your celebration.</li>
                  <li>One approved event per day, so your date receives full attention.</li>
                  <li>Direct planning with Mr. E from consultation through the event itself.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Team / Mr. E Spotlight - with real photo */}
      <section className="bg-background px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="relative">
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-teal/20 bg-gray-100">
                <EditorialImage
                  src="/images/mr-e.jpg"
                  alt="Edson Lumajen Azuelo (Mr. E), founder of EVENTGURU, seated in front of an illuminated fountain"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              <div className="absolute -bottom-6 -left-6 flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-teal/10 shadow-lg">
                <Heart className="h-10 w-10 text-teal" />
              </div>
            </div>
            <div className="space-y-6">
              <span className="inline-flex items-center rounded-full bg-teal/10 px-3 py-1 text-sm font-semibold text-teal">
                Meet the Founder
              </span>
              <h2 className="font-serif text-3xl font-bold text-charcoal sm:text-4xl">
                Edson Lumajen Azuelo — <span className="text-teal">Mr. E</span>
              </h2>
              <p className="leading-relaxed text-ink-secondary">
                Mr. E coordinates and styles celebrations for couples who want their day to feel deeply personal
                and carefully executed, with direct involvement rather than a handoff to a rotating team.
              </p>
              <p className="leading-relaxed text-ink-secondary">
                His approach is simple: listen first, design second, execute with precision. Every couple gets his direct
                attention — from the first consultation to the final send-off. No detail is too small, no request too specific.
              </p>
              <div className="flex flex-wrap gap-4 pt-4">
                <Link
                  href="/packages"
                  className="rounded-lg bg-teal px-6 py-2.5 font-medium text-white transition-colors hover:bg-teal/90"
                >
                  View Packages
                </Link>
                <Link
                  href="/gallery"
                  className="rounded-lg border-2 border-teal px-6 py-2.5 font-medium text-teal transition-colors hover:bg-teal/5"
                >
                  See Our Work
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Location & Contact Preview - with real photo */}
      <section className="bg-white px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 space-y-4 text-center">
            <span className="inline-flex items-center rounded-full bg-teal/10 px-3 py-1 text-xs font-semibold text-teal">
              Visit Us
            </span>
            <h2 className="font-serif text-3xl font-bold text-charcoal sm:text-4xl">
              Office Visits by Appointment
            </h2>
            <p className="mx-auto max-w-2xl leading-relaxed text-ink-secondary">
              We believe the best planning happens face-to-face. Schedule a consultation to discuss your vision,
              explore styling options, and experience the personal touch that sets EVENTGURU apart.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-3 rounded-2xl border border-teal/10 bg-background p-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-teal/10">
                <MapPin className="h-7 w-7 text-teal" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-charcoal">Location</h3>
              <p className="text-sm text-ink-secondary">
                Bacolod City, Negros Occidental<br />
                Office visits by appointment
              </p>
            </div>

            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-teal/20 bg-gray-100 md:col-span-2 lg:col-span-1">
              <EditorialImage
                src="/images/gallery/white-floral-arch-red-carpet-aisle.jpg"
                alt="White floral arch with red carpet aisle — ceremony styled by Mr. E"
                fill
                className="object-cover object-center"
                sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
              />
            </div>

            <div className="space-y-3 rounded-2xl border border-teal/10 bg-background p-6 text-center md:col-span-1 lg:col-span-1">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-teal/10">
                <Calendar className="h-7 w-7 text-teal" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-charcoal">Schedule a Visit</h3>
              <p className="text-sm text-ink-secondary">
                By appointment only<br />
                Monday–Saturday: 9AM–6PM
              </p>
            </div>

            <div className="space-y-3 rounded-2xl border border-teal/10 bg-background p-6 text-center md:col-span-1 lg:col-span-1">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-teal/10">
                <Shield className="h-7 w-7 text-teal" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-charcoal">Ready to Begin?</h3>
              <Link
                href="/contact"
                className="inline-flex items-center text-sm font-medium text-teal transition-colors hover:text-teal/80"
              >
                Book a Consultation
                <Sparkles className="ml-1 h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

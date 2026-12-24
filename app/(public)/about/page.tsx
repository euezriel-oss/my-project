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
    <main className="flex-1 flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-28">
        <div className="absolute inset-0 bg-background" />

        <div className="relative mx-auto max-w-7xl">
          <div className="space-y-6 text-center">
            <span className="inline-flex items-center rounded-full bg-[#F0E6DA] px-4 py-1.5 text-sm font-semibold text-[#7A4A2C]">
              Our Story
            </span>
            <h1 className="mt-4 font-serif text-4xl font-bold text-[#2A2622] sm:text-5xl lg:text-6xl">
              Founded by <span className="text-[#7A4A2C]">Mr. E</span> — Edson Lumajen Azuelo
            </h1>
            <p className="mx-auto max-w-3xl text-lg leading-relaxed text-[#665E55] sm:text-xl">
              Where every celebration begins with a personal touch. We don&apos;t just coordinate events — we craft experiences
              that reflect your unique story, handled with the care and precision of someone who treats every detail as their own.
            </p>
            <div className="flex flex-col items-center justify-center gap-4 pt-4 sm:flex-row">
              <Link
                href="/packages"
                className="eg-button eg-button--solid rounded-xl px-8 py-3.5 text-sm font-semibold text-white shadow-soft transition-all hover:bg-[#5F3A2C] sm:w-auto">
                <span>Explore Packages</span>
              </Link>
              <Link
                href="/contact"
                className="eg-button eg-button--outline rounded-xl border-2 border-[#7A4A2C] px-8 py-3.5 text-sm font-semibold text-[#7A4A2C] transition-all hover:bg-[#F0E6DA] sm:w-auto">
                <span>Book a Consultation</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Values */}
      <section className="px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 lg:gap-12">
            <div className="space-y-8 lg:col-span-2">
              <div>
                <h2 className="mb-4 font-serif text-3xl font-bold text-[#2A2622] sm:text-4xl">
                  The <span className="text-[#7A4A2C]">Personal Touch</span> in Every Event
                </h2>
                <p className="mb-6 leading-relaxed text-[#332D26]">
                  Founded and personally styled by <strong className="text-[#2A2622]">Edson Lumajen Azuelo (Mr. E)</strong>,
                  EVENTGURU was born from a simple belief: every celebration deserves to be handled with genuine care,
                  not just professional efficiency.
                </p>
                <p className="mb-6 leading-relaxed text-[#332D26]">
                  From intimate civil ceremonies to grand church weddings and milestone celebrations, Mr. E works closely
                  with each celebrant — listening to your vision, understanding your story, and translating it into a
                  seamless experience where you can rest easy knowing everything is handled with care.
                </p>
                <p className="leading-relaxed text-[#332D26]">
                  We coordinate weddings, catering, styling, and milestone events across Bacolod City and beyond.
                  Whether you&apos;re planning a romantic garden ceremony or a lavish hotel reception, our signature packages
                  and fully customizable options ensure your day is exactly as you imagined — or better.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="space-y-3 rounded-2xl border border-[#D9D0C4] bg-[#F7F3EC] p-6">
                  <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0E6DA]">
                      <Heart className="h-6 w-6 text-[#7A4A2C]" />
                    </div>
                    <h3 className="font-serif text-xl font-bold text-[#2A2622]">Passion-Driven</h3>
                  </div>
                  <p className="text-sm leading-relaxed text-[#332D26]">
                    Every event is a labor of love. Mr. E&apos;s passion for designing and decorating shines through in every detail.
                  </p>
                </div>

                <div className="space-y-3 rounded-2xl border border-[#D9D0C4] bg-[#F7F3EC] p-6">
                  <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0E6DA]">
                      <Shield className="h-6 w-6 text-[#7A4A2C]" />
                    </div>
                    <h3 className="font-serif text-xl font-bold text-[#2A2622]">Personal Accountability</h3>
                  </div>
                  <p className="text-sm leading-relaxed text-[#332D26]">
                    You work directly with Mr. E — no handoffs to junior coordinators. Your vision stays intact from consultation to celebration.
                  </p>
                </div>

                <div className="space-y-3 rounded-2xl border border-[#D9D0C4] bg-[#F7F3EC] p-6">
                  <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0E6DA]">
                      <Sparkles className="h-6 w-6 text-[#7A4A2C]" />
                    </div>
                    <h3 className="font-serif text-xl font-bold text-[#2A2622]">Bespoke Styling</h3>
                  </div>
                  <p className="text-sm leading-relaxed text-[#332D26]">
                    No cookie-cutter templates. Floral designs, staging, lighting, and themes are custom-crafted for each event.
                  </p>
                </div>

                <div className="space-y-3 rounded-2xl border border-[#D9D0C4] bg-[#F7F3EC] p-6">
                  <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0E6DA]">
                      <Users className="h-6 w-6 text-[#7A4A2C]" />
                    </div>
                    <h3 className="font-serif text-xl font-bold text-[#2A2622]">End-to-End Coordination</h3>
                  </div>
                  <p className="text-sm leading-relaxed text-[#332D26]">
                    From venue sourcing and vendor management to day-of execution — we handle it all so you don&apos;t have to.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-2xl border border-[#D9D0C4] bg-[#F7F3EC] p-6 sm:p-8">
                <div className="flex items-center space-x-3">
                  <Award className="h-7 w-7 text-[#7A4A2C]" />
                  <h3 className="font-serif text-2xl font-bold text-[#2A2622]">Our Promise</h3>
                </div>
                <blockquote className="border-l-4 border-[#7A4A2C] pl-4 text-base italic leading-relaxed text-[#332D26] sm:text-lg">
                  &ldquo;My passion is designing and decorating. I work closely with each celebrant so you can rest easy,
                  knowing everything is handled with care.&rdquo;
                </blockquote>
                <cite className="block text-right text-sm font-semibold text-[#7A4A2C]">
                  — Edson Lumajen Azuelo (Mr. E)
                </cite>
              </div>

              <div className="rounded-2xl border border-[#D9D0C4] bg-[#F7F3EC] p-6">
                <h3 className="font-serif text-xl font-bold text-[#2A2622]">What you can expect</h3>
                <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#332D26]">
                  <li>Four signature packages, each customizable around your celebration.</li>
                  <li>One approved event per day, so your date receives full attention.</li>
                  <li>Direct planning with Mr. E from consultation through the event itself.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Founder Spotlight with real photo */}
      <section className="px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="relative">
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-[#D9D0C4] bg-[#F7F3EC]">
                <EditorialImage
                  src="/images/mr-e.jpg"
                  alt="Edson Lumajen Azuelo (Mr. E), founder of EVENTGURU, seated in front of an illuminated fountain"
                  fill
                  className="object-cover object-center"
                />
              </div>
              <div className="absolute -bottom-6 -left-6 flex h-24 w-24 items-center justify-center rounded-full border-4 border-[#F7F3EC] bg-[#F0E6DA] shadow-lg">
                <Heart className="h-10 w-10 text-[#7A4A2C]" />
              </div>
            </div>
            <div className="space-y-6">
              <span className="inline-flex items-center rounded-full bg-[#F0E6DA] px-3 py-1 text-sm font-semibold text-[#7A4A2C]">
                Meet the Founder
              </span>
              <h2 className="font-serif text-3xl font-bold text-[#2A2622] sm:text-4xl">
                Edson Lumajen Azuelo — <span className="text-[#7A4A2C]">Mr. E</span>
              </h2>
              <p className="leading-relaxed text-[#332D26]">
                Mr. E coordinates and styles celebrations for couples who want their day to feel deeply personal
                and carefully executed, with direct involvement rather than a handoff to a rotating team.
              </p>
              <p className="leading-relaxed text-[#332D26]">
                His approach is simple: listen first, design second, execute with precision. Every couple gets his direct
                attention — from the first consultation to the final send-off. No detail is too small, no request too specific.
              </p>
              <div className="flex flex-wrap gap-4 pt-4">
                <Link
                  href="/packages"
                  className="rounded-lg bg-[#7A4A2C] px-6 py-2.5 font-medium text-white transition-colors hover:bg-[#5F3A2C]">
                  View Packages
                </Link>
                <Link
                  href="/gallery"
                  className="rounded-lg border-2 border-[#7A4A2C] px-6 py-2.5 font-medium text-[#7A4A2C] transition-colors hover:bg-[#F0E6DA]">
                  See Our Work
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Location & Contact Preview */}
      <section className="px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 space-y-4 text-center">
            <span className="inline-flex items-center rounded-full bg-[#F0E6DA] px-3 py-1 text-xs font-semibold text-[#7A4A2C]">
              Visit Us
            </span>
            <h2 className="font-serif text-3xl font-bold text-[#2A2622] sm:text-4xl">
              Office Visits by Appointment
            </h2>
            <p className="mx-auto max-w-2xl leading-relaxed text-[#332D26] sm:text-xl">
              We believe the best planning happens face-to-face. Schedule a consultation to discuss your vision,
              explore styling options, and experience the personal touch that sets EVENTGURU apart.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-3 rounded-2xl border border-[#D9D0C4] bg-[#F7F3EC] p-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#F0E6DA]">
                <MapPin className="h-7 w-7 text-[#7A4A2C]" aria-hidden="true" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-[#2A2622]">Location</h3>
              <p className="text-sm text-[#665E55]">
                Bacolod City, Negros Occidental<br />
                Office visits by appointment
              </p>
            </div>

            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#D9D0C4] bg-[#F7F3EC] md:col-span-2 lg:col-span-1">
              <EditorialImage
                src="/images/gallery/white-floral-arch-red-carpet-aisle.jpg"
                alt="White floral arch with red carpet aisle — ceremony styled by Mr. E"
                fill
                className="object-cover object-center"
              />
            </div>

            <div className="space-y-3 rounded-2xl border border-[#D9D0C4] bg-[#F7F3EC] p-6 text-center md:col-span-1 lg:col-span-1">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#F0E6DA]">
                <Calendar className="h-7 w-7 text-[#7A4A2C]" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-[#2A2622]">Schedule a Visit</h3>
              <p className="text-sm text-[#665E55]">
                By appointment only<br />
                Monday–Saturday: 9AM–6PM
              </p>
            </div>

            <div className="space-y-3 rounded-2xl border border-[#D9D0C4] bg-[#F7F3EC] p-6 text-center md:col-span-1 lg:col-span-1">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#F0E6DA]">
                <Shield className="h-7 w-7 text-[#7A4A2C]" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-[#2A2622]">Ready to Begin?</h3>
              <Link
                href="/contact"
                className="inline-flex items-center text-sm font-medium text-[#7A4A2C] transition-colors hover:text-[#7A4A2C]/80">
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

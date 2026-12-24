import { MapPin, Calendar, Sparkles } from 'lucide-react'
import { getSession } from '@/lib/session'
import { ContactInquiry } from './ContactInquiry'

export const metadata = {
  title: 'Contact Mr. E',
  description: 'Start planning your wedding or milestone event with Mr. E. Send a private inquiry or schedule an appointment in Bacolod City.',
  openGraph: {
    title: 'Contact Mr. E',
    description: 'Share your celebration vision and start a private inquiry with Mr. E.',
    images: ['/images/gallery/shoes-rings-invitation-white-roses.jpg'],
  },
}

const faqs = [
  {
    q: 'How far in advance should I book?',
    a: 'We recommend booking 6–12 months in advance for peak wedding months (December, February, April, June). For other events, 3–6 months is ideal. However, we do accommodate shorter timelines when availability permits — just ask!',
  },
  {
    q: 'Do you offer payment plans?',
    a: 'Yes. A 30% down payment secures your date upon Mr. E\'s approval. The remaining balance can be paid in installments leading up to your event. We accept GCash, bank transfer, and cash on visit.',
  },
  {
    q: 'Can I customize a package?',
    a: 'Absolutely. Every package is fully customizable — guest count, add-on services, styling details, and more. Mr. E works with you to tailor every aspect to your vision and budget.',
  },
  {
    q: 'What areas do you serve?',
    a: 'We\'re based in Bacolod City and serve all of Negros Occidental. For events outside the area, travel fees may apply. Contact us to discuss your specific location.',
  },
  {
    q: 'Do you provide catering?',
    a: 'Yes, we coordinate with trusted catering partners for all our packages. From buffet to plated dining, we\'ll match you with the right caterer for your guest count and preferences.',
  },
]

export default async function ContactPage() {
  const user = await getSession()

  return (
    <main className="flex-1 flex-col">
      <section className="relative overflow-hidden px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="absolute inset-0 bg-background" />

        <div className="relative mx-auto max-w-7xl">
          <div className="space-y-6 text-center">
            <span className="inline-flex items-center rounded-full bg-[#F0E6DA] px-4 py-1.5 text-sm font-semibold text-[#7A4A2C]">
              Let&apos;s Connect
            </span>
            <h1 className="mt-4 font-serif text-4xl font-bold text-[#2A2622] sm:text-5xl lg:text-6xl">
              Start Your <span className="text-[#7A4A2C]">Journey</span> with Mr. E
            </h1>
            <p className="mx-auto max-w-3xl text-lg leading-relaxed text-[#665E55] sm:text-xl">
              Every great celebration begins with a conversation. Share your vision, and let&apos;s craft something
              beautiful together. Office visits by appointment — we&apos;d love to meet you.
            </p>
          </div>
        </div>
      </section>

      <div className="border-t border-[#D9D0C4]" aria-hidden="true" />

      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 lg:gap-12">
            <div className="space-y-8 lg:col-span-1">
              <div className="space-y-6">
                <h2 className="font-serif text-2xl font-bold text-[#2A2622] sm:text-3xl">Visit or Inquire</h2>
                <p className="leading-relaxed text-[#332D26]">
                  We believe the best planning happens face-to-face. Schedule a consultation to discuss your vision,
                  explore styling options, and experience the personal touch that sets EVENTGURU apart.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-start space-x-4 rounded-2xl border border-[#D9D0C4] bg-[#F7F3EC] p-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F0E6DA]">
                    <MapPin className="h-6 w-6 text-[#7A4A2C]" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-[#2A2622]">Service Area</h3>
                    <p className="mt-1 text-sm text-[#665E55]">
                      Bacolod City, Negros Occidental<br />
                      Office visits by appointment
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-[#D9D0C4] bg-[#F0E6DA] p-4">
                <div className="flex items-center space-x-3">
                  <Calendar className="h-5 w-5 text-[#7A4A2C]" />
                  <span className="text-sm font-semibold text-[#2A2622]">Office Hours</span>
                </div>
                <div className="ml-8 space-y-1 text-sm text-[#665E55]">
                  <div className="flex justify-between"><span>Monday – Saturday</span><span className="font-medium">9:00 AM – 6:00 PM</span></div>
                  <div className="flex justify-between"><span>Sunday</span><span className="font-medium">By appointment only</span></div>
                  <div className="flex justify-between"><span>Holidays</span><span className="font-medium">By appointment only</span></div>
                </div>
                <p className="mt-2 text-xs text-[#7A4A2C]">Office visits by appointment only</p>
              </div>
            </div>

            <div className="lg:col-span-2">
              <ContactInquiry user={user} />
            </div>
          </div>
        </div>
      </section>

      <div className="border-t border-[#D9D0C4]" aria-hidden="true" />

      <section className="border-t border-[#D9D0C4] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-3xl">
          <div className="mb-12 space-y-4 text-center">
            <span className="inline-flex items-center rounded-full bg-[#F0E6DA] px-3 py-1 text-xs font-semibold text-[#7A4A2C]">
              Common Questions
            </span>
            <h2 className="font-serif text-3xl font-bold text-[#2A2622] sm:text-4xl">Frequently Asked</h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq) => (
              <details key={faq.q} className="group overflow-hidden rounded-xl border border-[#D9D0C4] bg-[#F7F3EC]">
                <summary className="flex cursor-pointer list-none items-center justify-between p-5">
                  <h3 className="pr-4 font-semibold text-[#2A2622]">{faq.q}</h3>
                  <Sparkles className="h-5 w-5 shrink-0 text-[#7A4A2C] transition-transform duration-200 var(--ease-out-strong) group-open:rotate-180" />
                </summary>
                <div className="px-5 pb-5 leading-relaxed text-[#332D26]">{faq.a}</div>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}

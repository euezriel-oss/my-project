import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

// P6: the public Contact page must not publish Mr. E's personal phone,
// email, street address or Facebook handle. The inquiry form and the chat
// route stay. The footer and the landing Call button may still show a phone.
const contactPage = readFileSync('app/(public)/contact/page.tsx', 'utf8')
const contactForm = readFileSync('app/(public)/contact/ContactInquiry.tsx', 'utf8')

describe('P6 contact page privacy', () => {
  it('removes the personal phone number and tel link from the contact page', () => {
    expect(contactPage).not.toContain('09771862707')
    expect(contactPage).not.toContain('0977 186 2707')
    expect(contactPage).not.toContain('tel:')
  })

  it('removes the personal email address and mailto link', () => {
    expect(contactPage).not.toContain('e.eventguru@gmail.com')
    expect(contactPage).not.toContain('mailto:')
  })

  it('removes the street address and barangay', () => {
    expect(contactPage).not.toContain('715 B.S. Aquino')
    expect(contactPage).not.toContain('Villamonte')
    expect(contactPage.toLowerCase()).not.toContain('brgy')
  })

  it('removes the Facebook card', () => {
    expect(contactPage).not.toContain('Facebook')
    expect(contactPage).not.toContain('facebook.com')
  })

  it('keeps the inquiry form and chat route intact', () => {
    expect(contactPage).toContain('ContactInquiry')
    expect(contactForm).toContain('/api/chat')
    expect(contactForm).toContain('PhoneInput')
  })

  it('does not publish the street address or a barangay on the about page', () => {
    const aboutPage = readFileSync('app/(public)/about/page.tsx', 'utf8')
    expect(aboutPage).not.toContain('715 B.S. Aquino')
    expect(aboutPage).not.toContain('Villamonte')
    expect(aboutPage.toLowerCase()).not.toContain('brgy')
  })

  it('does not publish the street address on the client payment page', () => {
    const paymentPage = readFileSync('app/client/payment/[bookingId]/page.tsx', 'utf8')
    expect(paymentPage).not.toContain('715 B.S. Aquino')
    expect(paymentPage).not.toContain('Villamonte')
  })
})

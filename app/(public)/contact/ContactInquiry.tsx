'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader, Send, Sparkles } from 'lucide-react'
import type { AppUser } from '@/components/Navbar'
import { PhoneInput } from '@/components/PhoneInput'
import { normalizePhone } from '@/lib/phone'

export function ContactInquiry({ user }: { user: AppUser | null }) {
  const router = useRouter()
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    eventType: '',
    eventDate: '',
    guestCount: '',
    message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [phoneError, setPhoneError] = useState('')

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    if (error) setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent('/contact')}`)
      return
    }
    if (user.role !== 'CLIENT') {
      setError('Please use a client account to send a pre-booking inquiry.')
      return
    }
    const phone = normalizePhone(formData.phone)
    if (!phone) {
      setPhoneError('Enter a valid international phone number')
      document.getElementById('contact-phone')?.focus()
      return
    }
    setSubmitting(true)

    try {
      const threadResponse = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      })
      const threadData = await threadResponse.json()
      if (!threadResponse.ok) throw new Error(threadData.error || 'Could not open your inquiry chat')

      const details = [
        `Name: ${formData.firstName.trim()} ${formData.lastName.trim()}`,
        `Email: ${formData.email.trim()}`,
        `Phone: ${phone}`,
        `Event type: ${formData.eventType || 'Not specified'}`,
        `Preferred date: ${formData.eventDate || 'Not specified'}`,
        `Estimated guests: ${formData.guestCount || 'Not specified'}`,
        '',
        formData.message.trim(),
      ].join('\n')
      const message = new FormData()
      message.set('content', details)
      const messageResponse = await fetch(`/api/chat/${threadData.thread.id}`, { method: 'POST', body: message })
      const messageData = await messageResponse.json()
      if (!messageResponse.ok) throw new Error(messageData.error || 'Your inquiry could not be sent')

      router.push(`/client/chat?thread=${encodeURIComponent(threadData.thread.id)}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send inquiry. Please try again or contact us directly.')
      setSubmitting(false)
    }
  }

  const inputClass = 'w-full rounded-[var(--radius-control)] border border-[#D9D0C4] bg-[#F7F3EC] px-4 py-3 text-sm text-[#2A2622] outline-none transition-colors focus:border-[#7A4A2C] focus:ring-2 focus:ring-[#7A4A2C]/20'
  const labelClass = 'mb-1.5 block text-xs font-semibold text-[#2A2622]'

  return (
    <div className="rounded-[2rem] border border-[#D9D0C4] bg-[#F7F3EC] p-6 sm:p-8">
      <div className="mb-8 space-y-4">
        <h2 className="font-bold text-xl sm:text-2xl tracking-tight text-[#2A2622]">
          Send Us a Message
        </h2>
        <p className="leading-relaxed text-[#4A443C]">
          Tell us about your event. Your message opens a private inquiry chat with Mr. E before you book.
        </p>
      </div>

      {error && (
        <div className="mb-6 flex items-start space-x-3 rounded-[var(--radius-control)] border border-[#E6D0C4] bg-[#F5E9DF] p-4" role="alert">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#7A4A2C]" />
          <p className="text-sm font-medium text-[#7A4A2C]">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="firstName" className={labelClass}>First Name *</label>
            <input
              type="text"
              id="firstName"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              required
              autoComplete="given-name"
              className={inputClass}
              placeholder="Edson"
            />
          </div>
          <div>
            <label htmlFor="lastName" className={labelClass}>Last Name *</label>
            <input
              type="text"
              id="lastName"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              required
              autoComplete="family-name"
              className={inputClass}
              placeholder="Azuelo"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="email" className={labelClass}>Email Address *</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              autoComplete="email"
              inputMode="email"
              className={inputClass}
              placeholder="e.eventguru@gmail.com"
            />
          </div>
          <div>
            <PhoneInput
              id="contact-phone"
              label="Phone Number"
              onChange={(value) => {
                setFormData((prev) => ({ ...prev, phone: value }))
                setPhoneError('')
                if (error) setError('')
              }}
              required
              error={phoneError}
              errorId="contact-phone-error"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div>
            <label htmlFor="eventType" className={labelClass}>Event Type</label>
            <select
              id="eventType"
              name="eventType"
              value={formData.eventType}
              onChange={handleChange}
              className={`${inputClass} bg-[#F7F3EC]`}
            >
              <option value="">Select event type</option>
              <option value="civil">Civil Wedding</option>
              <option value="church">Church Wedding</option>
              <option value="debut">Debut / 18th Birthday</option>
              <option value="corporate">Corporate Event</option>
              <option value="anniversary">Anniversary / Milestone</option>
              <option value="other">Other Celebration</option>
            </select>
          </div>
          <div>
            <label htmlFor="eventDate" className={labelClass}>Preferred Date</label>
            <input
              type="date"
              id="eventDate"
              name="eventDate"
              value={formData.eventDate}
              onChange={handleChange}
              min={new Date().toISOString().split('T')[0]}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="guestCount" className={labelClass}>Est. Guest Count</label>
            <input
              type="number"
              id="guestCount"
              name="guestCount"
              value={formData.guestCount}
              onChange={handleChange}
              min="10"
              max="1000"
              inputMode="numeric"
              className={inputClass}
              placeholder="100"
            />
          </div>
        </div>

        <div>
          <label htmlFor="message" className={labelClass}>Tell Us About Your Vision *</label>
          <textarea
            id="message"
            name="message"
            value={formData.message}
            onChange={handleChange}
            required
            rows={5}
            className={`${inputClass} resize-none`}
            placeholder="Describe your dream celebration — theme, colors, special requests, venue ideas, or anything else you'd like Mr. E to know..."
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center space-x-2 rounded-[var(--radius-control)] bg-[#7A4A2C] py-3.5 text-sm font-semibold text-white shadow-soft transition-all hover:bg-[#5F3A22] disabled:opacity-50 active:scale-95"
        >
          {submitting && <Loader className="h-5 w-5 animate-spin" />}
          <span>{submitting ? 'Opening chat...' : 'Chat with Mr. E'}</span>
          <Send className="h-5 w-5" />
        </button>

        <p className="text-center text-xs text-[#4A443C]">
          {user ? 'Your inquiry will be saved in your private chat with Mr. E.' : 'You’ll be asked to log in before your inquiry is sent.'}
        </p>
      </form>
    </div>
  )
}

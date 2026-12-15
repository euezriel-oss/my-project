'use client'

import React, { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { ArrowLeft, CreditCard, ShieldCheck, AlertCircle, Loader, CheckCircle2 } from 'lucide-react'
import { moneyExceeds, percentageOf, roundMoney } from '@/lib/money'

const PAYMENT_METHODS = [
  { key: 'GCASH', label: 'GCash' },
  { key: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { key: 'CASH_ON_VISIT', label: 'Cash on Visit' },
] as const
type PaymentMethod = typeof PAYMENT_METHODS[number]['key']

interface Booking {
  id: string
  totalPrice: number | null
  amountPaid: number
  remainingBalance: number | null
  package: { name: string } | null
  eventType: string
}

export default function PaymentPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const [booking, setBooking] = useState<Booking | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // Payment Form State
  const [amount, setAmount] = useState<string>('')
  const [method, setMethod] = useState<PaymentMethod>('GCASH')
  const [referenceNumber, setReferenceNumber] = useState('')
  const [proofImage, setProofImage] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError('')
    fetch('/api/bookings')
      .then(async (res) => {
        const data = await res.json().catch(() => null)
        if (!res.ok) throw new Error(data?.error || 'Could not load your bookings')
        const found = (data?.bookings as Booking[] | undefined)?.find((b) => b.id === resolvedParams.bookingId)
        if (!found) throw new Error('Booking not found. It may have been removed or belong to another account.')
        if (cancelled) return
        setBooking(found)
        if (found.totalPrice != null && found.remainingBalance != null) {
          // Default amount to 30% downpayment or remaining balance
          const downPayment = percentageOf(found.totalPrice, 30)
          const defaultAmt = found.amountPaid === 0
            ? Math.min(downPayment, found.remainingBalance)
            : found.remainingBalance
          setAmount(roundMoney(defaultAmt).toString())
        }
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Could not load payment details')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [resolvedParams.bookingId])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-teal/20" />
          <p className="mt-4 text-charcoal/60">Loading payment details...</p>
        </div>
      </div>
    )
  }

  if (loadError || !booking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center max-w-md space-y-4">
          <AlertCircle className="w-10 h-10 mx-auto text-coral" />
          <h1 className="font-serif text-2xl font-bold text-charcoal">Payment details unavailable</h1>
          <p className="text-sm text-text-secondary">{loadError || 'Booking not found.'}</p>
          <Link href="/client/bookings" className="inline-flex items-center rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-white">
            Back to my bookings
          </Link>
        </div>
      </div>
    )
  }

  const quotePending = booking.totalPrice == null || booking.remainingBalance == null
  const packageName = booking.package?.name || 'Custom Event'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const numAmount = roundMoney(Number(amount))
    if (quotePending) {
      setError('Your event quote is not final yet. Please wait for Mr. E to set the price.')
      return
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Please enter a valid amount')
      return
    }

    if (moneyExceeds(numAmount, booking.remainingBalance ?? 0)) {
      setError(`Amount cannot exceed remaining balance of ₱${(booking.remainingBalance ?? 0).toLocaleString()}`)
      return
    }

    if (!referenceNumber) {
      setError('Please provide a reference number or receipt code')
      return
    }

    if (method !== 'CASH_ON_VISIT' && !proofImage) {
      setError('Please upload proof of your GCash or bank payment')
      return
    }

    setSubmitting(true)

    try {
      const formData = new FormData()
      formData.set('bookingId', booking.id)
      formData.set('amount', String(numAmount))
      formData.set('method', method)
      formData.set('referenceNumber', referenceNumber)
      if (proofImage) formData.set('proofImage', proofImage)

      const res = await fetch('/api/payments', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to submit payment')
        setSubmitting(false)
        return
      }

      setSuccess(true)
      setTimeout(() => {
        router.push(`/client/bookings/${booking.id}`)
      }, 2000)
    } catch (err) {
      setError('An error occurred. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex-1 w-full space-y-6">
        <Link
          href={`/client/bookings/${booking.id}`}
          className="inline-flex items-center text-sm font-medium text-ink-secondary hover:text-teal transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Back to booking details
        </Link>

        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-teal/10 space-y-6">
          <div className="border-b border-gray-100 pb-4">
            <h1 className="font-serif text-3xl font-bold text-charcoal">
              Submit Payment
            </h1>
            <p className="text-sm text-text-secondary mt-1">
              For {packageName} ({booking.eventType})
            </p>
          </div>

          {/* Balance overview */}
          <div className="p-4 rounded-xl bg-background border border-teal/10 flex justify-between items-center text-sm">
            <div>
              <p className="text-xs text-ink-secondary">Remaining Balance</p>
              <p className="text-2xl font-serif font-bold text-teal">
                {quotePending ? 'Awaiting quote' : `₱${(booking.remainingBalance ?? 0).toLocaleString()}`}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-ink-secondary">Total Contract</p>
              <p className="font-semibold text-charcoal">
                {quotePending ? 'Awaiting quote' : `₱${(booking.totalPrice ?? 0).toLocaleString()}`}
              </p>
            </div>
          </div>

          {/* Payment Instructions for Mr. E */}
          <div className="p-4 rounded-xl bg-teal/5 border border-teal/20 space-y-2 text-xs text-ink">
            <p className="font-semibold text-teal flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Official Account Details for Edson Lumajen Azuelo:</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-ink-secondary">
              <div>
                <strong>GCash:</strong> 0977 186 2707 (Edson A.)
              </div>
              <div>
                <strong>Bank (BDO):</strong> 0012-3456-7890 (Edson Azuelo)
              </div>
            </div>
            <p className="text-[11px] text-ink-secondary pt-1">
              For cash payments, arrange an office visit in Bacolod City through your chat with Mr. E.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-coral shrink-0 mt-0.5" />
              <p className="text-xs text-coral font-medium">{error}</p>
            </div>
          )}

          {success && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-1">
              <CheckCircle2 className="w-6 h-6 text-emerald-700 mx-auto" />
              <p className="text-sm font-semibold text-emerald-900">
                Payment recorded successfully!
              </p>
              <p className="text-xs text-emerald-700">
                Mr. E will verify and confirm your transaction shortly.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-charcoal mb-1">
                Payment Method *
              </label>
              <div className="grid grid-cols-3 gap-3">
                {PAYMENT_METHODS.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setMethod(m.key)}
                    className={`py-3 px-2 rounded-xl border text-xs font-semibold text-center transition-all ${
                      method === m.key
                        ? 'border-teal bg-teal text-white shadow-soft'
                        : 'border-gray-200 text-charcoal hover:border-teal/40'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-charcoal mb-1">
                Amount (PHP) *
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                max={booking.remainingBalance ?? undefined}
                min={1}
                className="w-full px-4 py-2.5 rounded-lg border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                placeholder="Enter amount"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-charcoal mb-1">
                Reference Number / Transaction Code *
              </label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                placeholder="e.g. GCash Ref # or Cash Receipt #"
                required
              />
            </div>

            <div>
              <label htmlFor="proofImage" className="block text-sm font-semibold text-charcoal mb-1">
                Proof of Payment {method !== 'CASH_ON_VISIT' ? '*' : '(optional)'}
              </label>
              <input
                id="proofImage"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => setProofImage(e.target.files?.[0] || null)}
                className="w-full rounded-lg border border-teal/20 bg-white px-4 py-2.5 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-teal/10 file:px-3 file:py-1.5 file:font-semibold file:text-teal"
                required={method !== 'CASH_ON_VISIT'}
              />
              <p className="mt-1 text-xs text-ink-secondary">JPG, PNG, WEBP, or GIF, up to 5 MB.</p>
            </div>

            <button
              type="submit"
              disabled={submitting || success || quotePending}
              className="w-full py-3.5 rounded-xl bg-teal text-white font-semibold text-sm hover:bg-teal/90 disabled:opacity-50 transition-all shadow-soft flex items-center justify-center space-x-2"
            >
              {submitting && <Loader className="w-4 h-4 animate-spin" />}
              <span>{quotePending ? 'Awaiting quote' : submitting ? 'Submitting...' : 'Submit Payment for Verification'}</span>
            </button>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  )
}

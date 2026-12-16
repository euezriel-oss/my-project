'use client'

import React, { useEffect, useState, use } from 'react'
import Link from 'next/link'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { StatusTimeline } from '@/components/StatusTimeline'
import { CancelBookingDialog } from '@/components/CancelBookingDialog'
import { RatingCard } from '@/components/RatingCard'
import { ArrowLeft, CreditCard, Calendar, MapPin, Users, Sparkles, History } from 'lucide-react'

interface BookingDetail {
  id: string
  type?: 'PACKAGE' | 'CUSTOM'
  eventType: string
  eventDate: string
  venue: string
  expectedGuestCount: number
  preferredTheme: string
  notes: string
  status: string
  statusTimeline: string
  totalPrice: number | null
  amountPaid: number
  remainingBalance: number | null
  rejectionReason?: string
  package?: {
    name: string
    basePrice: number | null
  } | null
  addOns: Array<{
    quantity: number
    addOn: {
      name: string
      price: number | null
      unit: string
    }
  }>
  payments: Array<{
    id: string
    amount: number
    method: string
    referenceNumber: string
    status: string
    createdAt: string
    rejectionReason?: string
  }>
  rating?: {
    id: string
    score: number
    comment?: string | null
    adminReply?: string | null
  } | null
  ratings?: Array<{
    id: string
    score: number
    comment?: string | null
    adminReply?: string | null
  }>
  changeLogs?: Array<{
    id: string
    fieldName: string
    oldValue: string
    newValue: string
    changeDescription: string
    createdAt: string
  }>
}

export default function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const [booking, setBooking] = useState<BookingDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    fetch('/api/bookings')
      .then(async (res) => {
        const data = await res.json().catch(() => null)
        if (!res.ok) throw new Error(data?.error || 'Failed to load booking')
        const found = (data?.bookings as BookingDetail[] | undefined)?.find((b) => b.id === resolvedParams.id)
        if (!found) throw new Error('Booking not found.')
        setBooking(found)
      })
      .catch((err) => {
        console.error(err)
        setBooking(null)
        setLoadError(err instanceof Error ? err.message : 'Failed to load booking')
      })
      .finally(() => setLoading(false))
  }, [resolvedParams.id])

  if (loading || !booking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        {loading ? (
          <div className="animate-pulse text-center">
            <div className="w-16 h-16 mx-auto rounded-full bg-teal/20" />
            <p className="mt-4 text-charcoal/60">Loading booking details...</p>
          </div>
        ) : (
          <div className="text-center max-w-md space-y-4 px-4">
            <p className="text-sm text-text-secondary">{loadError || 'Booking not found.'}</p>
            <Link href="/client/bookings" className="inline-flex rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-white">
              Back to my bookings
            </Link>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex-1 w-full space-y-8">
        <Link
          href="/client/bookings"
          className="inline-flex items-center text-sm font-medium text-ink-secondary hover:text-teal transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Back to all bookings
        </Link>

        {/* Status Timeline */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-teal/10">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-6 border-b border-gray-100 gap-4">
            <div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-teal/10 text-teal">
                {booking.eventType}
              </span>
              <h1 className="font-serif text-3xl font-bold text-charcoal mt-1">
                {booking.package?.name ? `${booking.package.name} Package` : 'Custom Event Plan'}
              </h1>
              <p className="text-xs text-ink-secondary">
                Event ID: {booking.id.slice(-8).toUpperCase()}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {(booking.remainingBalance ?? 0) > 0 && booking.status === 'APPROVED' && (
                <Link
                  href={`/client/payment/${booking.id}`}
                  className="min-h-11 px-5 py-2.5 rounded-xl bg-teal text-white font-semibold text-sm hover:bg-teal/90 transition-all shadow-soft flex items-center space-x-2"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Make Payment</span>
                </Link>
              )}
              {(booking.status === 'PENDING' || booking.status === 'APPROVED') && (
                <CancelBookingDialog bookingId={booking.id} status={booking.status} onCancelled={(status) => setBooking((current) => current ? { ...current, status } : current)} />
              )}
            </div>
          </div>

          <StatusTimeline status={booking.status} timelineJson={booking.statusTimeline} />
        </div>

        {/* Two-column layout for details and payments */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left 2 cols: Details */}
          <div className="lg:col-span-2 space-y-8">
            {/* Event Specs */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-teal/10 space-y-4">
              <h2 className="font-serif text-xl font-bold text-charcoal">
                Event Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="flex items-center space-x-3 text-ink-secondary">
                  <Calendar className="w-5 h-5 text-teal shrink-0" />
                  <div>
                    <p className="text-xs text-text-secondary">Date</p>
                    <p className="font-semibold text-charcoal">
                      {new Date(booking.eventDate).toLocaleDateString(undefined, {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3 text-ink-secondary">
                  <MapPin className="w-5 h-5 text-teal shrink-0" />
                  <div>
                    <p className="text-xs text-text-secondary">Venue</p>
                    <p className="font-semibold text-charcoal">{booking.venue}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3 text-ink-secondary">
                  <Users className="w-5 h-5 text-teal shrink-0" />
                  <div>
                    <p className="text-xs text-text-secondary">Guests</p>
                    <p className="font-semibold text-charcoal">{booking.expectedGuestCount} persons</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3 text-ink-secondary">
                  <Sparkles className="w-5 h-5 text-teal shrink-0" />
                  <div>
                    <p className="text-xs text-text-secondary">Theme</p>
                    <p className="font-semibold text-charcoal">{booking.preferredTheme || 'Custom'}</p>
                  </div>
                </div>
              </div>

              {booking.notes && (
                <div className="pt-4 border-t border-gray-100 text-xs">
                  <span className="font-semibold text-charcoal">Notes:</span>
                  <p className="text-ink-secondary mt-1">{booking.notes}</p>
                </div>
              )}
            </div>

            {/* Change History Log (Owner updates) */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-teal/10 space-y-4">
              <h2 className="font-serif text-xl font-bold text-charcoal flex items-center space-x-2">
                <History className="w-5 h-5 text-teal" />
                <span>Event Change Log</span>
              </h2>

              {!booking.changeLogs || booking.changeLogs.length === 0 ? (
                <p className="text-xs text-ink-secondary">No changes have been recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {booking.changeLogs.map((log) => (
                    <div key={log.id} className="p-3 rounded-xl bg-background border border-teal/10 text-xs space-y-1">
                      <div className="flex justify-between font-semibold text-charcoal">
                        <span>{log.changeDescription}</span>
                        <span className="text-ink-secondary">
                          {new Date(log.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="text-ink-secondary flex gap-2">
                        <span className="line-through text-red-500">{log.oldValue}</span>
                        <span>→</span>
                        <span className="text-teal font-medium">{log.newValue}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Financials & Payments */}
          <div className="space-y-6">
            {/* Rating Card for Completed Bookings */}
            {booking.status === 'COMPLETED' && (
              <RatingCard
                bookingId={booking.id}
                existing={booking.ratings?.[0] || null}
                onSaved={() => window.location.reload()}
              />
            )}

            <div className="bg-white rounded-2xl p-6 shadow-soft border border-teal/10 space-y-4">
              <h2 className="font-serif text-xl font-bold text-charcoal">
                Financial Summary
              </h2>

              <div className="space-y-2 text-sm text-ink-secondary pb-4 border-b border-gray-100">
                <div className="flex justify-between gap-4">
                  <span>Agreed total:</span>
                  <span className="font-semibold text-charcoal">{booking.totalPrice === null ? 'Not set' : `₱${booking.totalPrice.toLocaleString()}`}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span>Confirmed paid:</span>
                  <span className="font-semibold text-emerald-700">₱{booking.amountPaid.toLocaleString()}</span>
                </div>
                <div className="flex justify-between gap-4 text-base font-bold text-charcoal pt-2">
                  <span>Remaining balance:</span>
                  <span className="text-teal">{booking.remainingBalance === null ? 'Not set' : `₱${booking.remainingBalance.toLocaleString()}`}</span>
                </div>
              </div>

              {/* Status pill */}
              <div className="text-center pt-2">
                <span
                  className={`inline-block px-4 py-1.5 rounded-full text-xs font-bold ${
                    booking.totalPrice === null
                      ? 'bg-teal/10 text-teal'
                      : booking.remainingBalance === 0
                      ? 'bg-emerald-100 text-emerald-800'
                      : booking.amountPaid > 0
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {booking.totalPrice === null
                    ? 'AWAITING AGREED TOTAL'
                    : booking.remainingBalance === 0
                    ? 'FULLY PAID'
                    : booking.amountPaid > 0
                    ? 'PARTIALLY PAID'
                    : 'UNPAID'}
                </span>
              </div>
            </div>

            {/* Payment Submissions List */}
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-teal/10 space-y-4">
              <h2 className="font-serif text-lg font-bold text-charcoal">
                Payment History
              </h2>

              {booking.payments.length === 0 ? (
                <p className="text-xs text-ink-secondary">No payments recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {booking.payments.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl border border-gray-100 text-xs space-y-1">
                      <div className="flex justify-between font-semibold text-charcoal">
                        <span>₱{p.amount.toLocaleString()}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            p.status === 'CONFIRMED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : p.status === 'PENDING_CONFIRMATION'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {p.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-ink-secondary">Method: {p.method.replace('_', ' ')}</p>
                      <p className="text-ink-secondary">Ref: {p.referenceNumber}</p>
                      {p.rejectionReason && (
                        <p className="text-coral italic">Reason: {p.rejectionReason}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

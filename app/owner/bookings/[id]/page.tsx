'use client'

import React, { useCallback, useEffect, useState, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { StatusTimeline } from '@/components/StatusTimeline'
import { useFeedback } from '@/components/FeedbackProvider'
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  CreditCard,
  Edit2,
  Save,
  X,
  Check,
  CheckCircle2,
  Clock,
  History,
  AlertCircle,
  Shield,
  Loader,
  Phone,
  Mail,
  Sparkles,
  Package,
} from 'lucide-react'

interface BookingDetail {
  id: string
  eventType: string
  eventDate: string
  venue: string
  venueType?: string | null
  venueId?: string | null
  venueIsCustom?: boolean
  expectedGuestCount: number
  preferredTheme?: string | null
  budget?: number | null
  notes?: string | null
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED'
  statusTimeline: string
  totalPrice: number | null
  amountPaid: number
  remainingBalance: number | null
  rejectionReason?: string | null
  createdAt: string
  client: {
    id: string
    firstName: string
    lastName: string
    email: string
    phone: string
  }
  package?: {
    id: string
    name: string
    basePrice: number | null
    inclusions: string
  } | null
  addOns: Array<{
    id: string
    quantity: number
    addOn: {
      id: string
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
  }>
  changeLogs?: Array<{
    id: string
    fieldName: string
    oldValue: string | null
    newValue: string | null
    changeDescription: string
    createdAt: string
    user: {
      firstName: string
      lastName: string
      role: string
    }
  }>
}

export default function OwnerBookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const { toast } = useFeedback()
  const [booking, setBooking] = useState<BookingDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [addingVenue, setAddingVenue] = useState(false)

  // Edit form state
  const [editEventDate, setEditEventDate] = useState('')
  const [editVenue, setEditVenue] = useState('')
  const [editGuests, setEditGuests] = useState(100)
  const [editTheme, setEditTheme] = useState('')
  const [editNotes, setEditNotes] = useState('')
  const [editTotalPrice, setEditTotalPrice] = useState<string>('')

  const fetchBooking = useCallback(async () => {
    setLoadError('')
    try {
      const res = await fetch(`/api/bookings/${resolvedParams.id}`)
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to load booking')
      }
      setBooking(data?.booking || null)

      if (data.booking) {
        setEditEventDate(data.booking.eventDate)
        setEditVenue(data.booking.venue)
        setEditGuests(data.booking.expectedGuestCount)
        setEditTheme(data.booking.preferredTheme || '')
        setEditNotes(data.booking.notes || '')
        setEditTotalPrice(data.booking.totalPrice !== null ? String(data.booking.totalPrice) : '')
      }
    } catch (err) {
      console.error(err)
      setBooking(null)
      setLoadError(err instanceof Error ? err.message : 'Failed to load booking')
    } finally {
      setLoading(false)
    }
  }, [resolvedParams.id])

  useEffect(() => {
    fetchBooking()
  }, [fetchBooking])

  const handleApprove = async () => {
    if (!booking) return
    setActionLoading(true)
    try {
      const res = await fetch(`/api/bookings/${booking.id}/approve`, { method: 'POST' })
      if (res.ok) {
        toast('Booking approved.')
        await fetchBooking()
      } else {
        const data: { error?: string } | null = await res.json().catch(() => null)
        toast(data?.error || 'Failed to approve booking.', 'error')
      }
    } catch {
      toast('Error approving booking.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleComplete = async () => {
    if (!booking) return
    setActionLoading(true)
    try {
      const res = await fetch(`/api/bookings/${booking.id}/complete`, { method: 'POST' })
      if (res.ok) {
        toast('Event marked as completed.')
        await fetchBooking()
      } else {
        const data: { error?: string } | null = await res.json().catch(() => null)
        toast(data?.error || 'Failed to mark event as completed.', 'error')
      }
    } catch {
      toast('Error completing booking.', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleAddVenue = async () => {
    if (!booking?.venueIsCustom || !booking.venueType) return
    setAddingVenue(true)
    try {
      const res = await fetch('/api/venues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: booking.venue, type: booking.venueType, bookingId: booking.id }),
      })
      const data: { error?: string } = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not add this venue.')
      toast('Venue added to the shared list.')
      await fetchBooking()
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not add this venue.', 'error')
    } finally {
      setAddingVenue(false)
    }
  }

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!booking) return
    setSaving(true)

    try {
      const payload: {
        eventDate: string
        venue: string
        expectedGuestCount: number
        preferredTheme: string
        notes: string
        totalPrice?: number
      } = {
        eventDate: editEventDate,
        venue: editVenue,
        expectedGuestCount: editGuests,
        preferredTheme: editTheme,
        notes: editNotes,
      }

      if (editTotalPrice.trim() !== '') {
        payload.totalPrice = parseFloat(editTotalPrice)
      }

      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        setEditing(false)
        toast('Event details saved.')
        await fetchBooking()
      } else {
        const errData = await res.json()
        toast(errData.error || 'Failed to save changes.', 'error')
      }
    } catch {
      toast('Network error while saving.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading || !booking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        {loading ? (
          <div className="animate-pulse text-center">
            <div className="w-16 h-16 mx-auto rounded-full bg-teal/20" />
            <p className="mt-4 text-charcoal/60">Loading booking file...</p>
          </div>
        ) : (
          <div className="text-center max-w-md space-y-4 px-4">
            <p className="text-sm text-text-secondary">{loadError || 'Booking not found.'}</p>
            <Link href="/owner/bookings" className="inline-flex rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-white">
              Back to bookings
            </Link>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex-1 w-full space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/owner/bookings"
            className="inline-flex items-center text-sm font-medium text-ink-secondary hover:text-teal transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Back to all bookings
          </Link>

          <div className="flex items-center gap-2">
            {!editing && (
              <button
                onClick={() => setEditing(true)}
                className="px-4 py-2 rounded-xl bg-white border border-teal text-teal hover:bg-teal/5 text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-soft"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Event Details</span>
              </button>
            )}

            {booking.status === 'PENDING' && (
              <button
                onClick={handleApprove}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-soft disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Approve Booking</span>
              </button>
            )}

            {booking.status === 'APPROVED' && (
              <button
                onClick={handleComplete}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-soft disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Event Complete</span>
              </button>
            )}
          </div>
        </div>

        {/* Top Header Card */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-teal/10 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-6 border-b border-gray-100 gap-4">
            <div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-teal/10 text-teal">
                {booking.eventType} Ceremony
              </span>
              <h1 className="font-serif text-3xl font-bold text-charcoal mt-2">
                {booking.package?.name || 'Custom Styled'} Event
              </h1>
              <p className="text-text-secondary text-sm">
                Booking Reference #{booking.id.slice(-8).toUpperCase()}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs text-text-secondary">Contract Status</p>
              <p className="text-lg font-bold text-charcoal">{booking.status}</p>
              {booking.rejectionReason && (
                <p className="text-xs text-red-600 max-w-xs mt-1">
                  Reason: {booking.rejectionReason}
                </p>
              )}
            </div>
          </div>

          {/* Timeline tracker */}
          <StatusTimeline
            timelineJson={booking.statusTimeline}
            status={booking.status}
          />
        </div>

        {/* Edit Form OR Overview View */}
        {editing ? (
          <form onSubmit={handleSaveChanges} className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-teal/20 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <h2 className="font-serif text-2xl font-bold text-charcoal">
                Edit Event Specifications & Contract
              </h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="text-xs font-semibold text-charcoal/60 hover:text-charcoal flex items-center gap-1"
              >
                <X className="w-4 h-4" /> Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="edit-event-date" className="block text-xs font-semibold text-charcoal mb-1">
                  Event Date (YYYY-MM-DD) *
                </label>
                <input
                  id="edit-event-date"
                  type="date"
                  value={editEventDate}
                  onChange={(e) => setEditEventDate(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                  required
                />
              </div>

              <div>
                <label htmlFor="edit-venue" className="block text-xs font-semibold text-charcoal mb-1">
                  Venue / Location *
                </label>
                <input
                  id="edit-venue"
                  type="text"
                  value={editVenue}
                  onChange={(e) => setEditVenue(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                  required
                />
              </div>

              <div>
                <label htmlFor="edit-guests" className="block text-xs font-semibold text-charcoal mb-1">
                  Expected Guest Count *
                </label>
                <input
                  id="edit-guests"
                  type="number"
                  value={editGuests}
                  onChange={(e) => setEditGuests(parseInt(e.target.value, 10))}
                  min={1}
                  className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                  required
                />
              </div>

              <div>
                <label htmlFor="edit-total-price" className="block text-xs font-semibold text-charcoal mb-1">
                  Total Contract Price (PHP)
                </label>
                <input
                  id="edit-total-price"
                  type="number"
                  value={editTotalPrice}
                  onChange={(e) => setEditTotalPrice(e.target.value)}
                  placeholder="Set or update official contract price"
                  className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="edit-theme" className="block text-xs font-semibold text-charcoal mb-1">
                  Preferred Theme / Styling Notes
                </label>
                <input
                  id="edit-theme"
                  type="text"
                  value={editTheme}
                  onChange={(e) => setEditTheme(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="edit-notes" className="block text-xs font-semibold text-charcoal mb-1">
                  Internal / Special Notes
                </label>
                <textarea
                  id="edit-notes"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-5 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-charcoal hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-teal text-white text-xs font-semibold hover:bg-teal/90 shadow-soft flex items-center space-x-1.5 disabled:opacity-50"
              >
                {saving ? <Loader className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Save Changes & Log History</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Event Specs (2 cols) */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-teal/10 space-y-6">
                <h3 className="font-serif text-xl font-bold text-charcoal">
                  Event Specifications
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="p-4 rounded-xl bg-background border border-teal/10 space-y-1">
                    <span className="text-xs text-text-secondary flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-teal" /> Event Date
                    </span>
                    <p className="font-semibold text-charcoal">
                      {new Date(booking.eventDate + 'T00:00:00').toLocaleDateString(undefined, {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-background border border-teal/10 space-y-1">
                    <span className="text-xs text-text-secondary flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-teal" /> Venue
                    </span>
                    <p className="font-semibold text-charcoal">{booking.venue}</p>
                    {booking.venueType && <p className="text-xs text-text-secondary">{booking.venueType}</p>}
                    {booking.venueIsCustom && <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
                      <p className="text-xs font-medium text-amber-900">Typed by client, not in the list</p>
                      <button type="button" onClick={handleAddVenue} disabled={addingVenue || !booking.venueType} className="mt-2 min-h-11 rounded-lg bg-teal px-3 text-xs font-semibold text-white hover:bg-teal/90 disabled:opacity-50">
                        {addingVenue ? 'Adding venue…' : 'Add to venue list'}
                      </button>
                    </div>}
                  </div>

                  <div className="p-4 rounded-xl bg-background border border-teal/10 space-y-1">
                    <span className="text-xs text-text-secondary flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-teal" /> Expected Guests
                    </span>
                    <p className="font-semibold text-charcoal">
                      {booking.expectedGuestCount} persons
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-background border border-teal/10 space-y-1">
                    <span className="text-xs text-text-secondary flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-teal" /> Preferred Theme
                    </span>
                    <p className="font-semibold text-charcoal">
                      {booking.preferredTheme || 'Client did not specify'}
                    </p>
                  </div>
                </div>

                {booking.notes && (
                  <div className="p-4 rounded-xl bg-background border border-teal/10 space-y-1">
                    <span className="text-xs text-text-secondary">Client Notes</span>
                    <p className="text-xs text-charcoal leading-relaxed">{booking.notes}</p>
                  </div>
                )}

                {/* Add-ons list */}
                {booking.addOns && booking.addOns.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                      Selected Add-Ons
                    </h4>
                    <div className="divide-y divide-gray-100 border border-teal/10 rounded-xl overflow-hidden">
                      {booking.addOns.map((item) => (
                        <div key={item.id} className="p-3.5 flex justify-between items-center text-xs">
                          <div>
                            <span className="font-semibold text-charcoal">{item.addOn.name}</span>
                            <span className="text-text-secondary ml-2">Qty: {item.quantity}</span>
                          </div>
                          <span className="font-medium text-teal">
                            {item.addOn.price ? `₱${(item.addOn.price * item.quantity).toLocaleString()}` : 'Custom Quote'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Change Log History */}
              <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-teal/10 space-y-4">
                <div className="flex items-center space-x-2 text-teal">
                  <History className="w-5 h-5" />
                  <h3 className="font-serif text-xl font-bold text-charcoal">
                    Modification Audit Trail
                  </h3>
                </div>

                {!booking.changeLogs || booking.changeLogs.length === 0 ? (
                  <p className="text-xs text-text-secondary">
                    No modifications have been recorded for this event yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {booking.changeLogs.map((log) => (
                      <div key={log.id} className="p-3.5 rounded-xl bg-background border border-teal/10 text-xs space-y-1">
                        <div className="flex justify-between items-center text-text-secondary">
                          <span className="font-semibold text-charcoal">
                            {log.user.firstName} {log.user.lastName} ({log.user.role})
                          </span>
                          <span>{new Date(log.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="text-charcoal font-medium">{log.changeDescription}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Client & Financial Sidebar (1 col) */}
            <div className="space-y-6">
              {/* Financial summary */}
              <div className="bg-white rounded-2xl p-6 shadow-soft border border-teal/10 space-y-4">
                <h3 className="font-serif text-xl font-bold text-charcoal">
                  Financials
                </h3>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Contract Value:</span>
                    <span className="font-bold text-charcoal">
                      {booking.totalPrice ? `₱${booking.totalPrice.toLocaleString()}` : 'Pending Quote'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Total Paid:</span>
                    <span className="font-bold text-emerald-700">
                      ₱{booking.amountPaid.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-gray-100 pt-3">
                    <span className="text-text-secondary font-semibold">Balance:</span>
                    <span className="font-serif text-xl font-bold text-teal">
                      ₱{(booking.remainingBalance || 0).toLocaleString()}
                    </span>
                  </div>
                </div>

                <Link
                  href="/owner/payments"
                  className="block text-center w-full py-2.5 rounded-xl bg-teal/10 text-teal hover:bg-teal hover:text-white font-semibold text-xs transition-all"
                >
                  View Payment Ledger
                </Link>
              </div>

              {/* Client Info Card */}
              <div className="bg-white rounded-2xl p-6 shadow-soft border border-teal/10 space-y-4">
                <h3 className="font-serif text-xl font-bold text-charcoal">
                  Client Profile
                </h3>

                <div className="space-y-2 text-xs">
                  <p className="font-semibold text-charcoal text-sm">
                    {booking.client.firstName} {booking.client.lastName}
                  </p>
                  <a
                    href={`tel:${booking.client.phone}`}
                    className="flex items-center space-x-2 text-teal hover:underline"
                  >
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>{booking.client.phone}</span>
                  </a>
                  <a
                    href={`mailto:${booking.client.email}`}
                    className="flex items-center space-x-2 text-text-secondary hover:underline"
                  >
                    <Mail className="w-4 h-4 shrink-0" />
                    <span>{booking.client.email}</span>
                  </a>
                </div>
              </div>

              {/* Payments record */}
              <div className="bg-white rounded-2xl p-6 shadow-soft border border-teal/10 space-y-4">
                <h3 className="font-serif text-lg font-bold text-charcoal">
                  Payment History ({booking.payments.length})
                </h3>

                {booking.payments.length === 0 ? (
                  <p className="text-xs text-text-secondary">No payments logged yet.</p>
                ) : (
                  <div className="space-y-2">
                    {booking.payments.map((p) => (
                      <div key={p.id} className="p-3 rounded-xl bg-background border border-teal/10 text-xs flex justify-between items-center">
                        <div>
                          <p className="font-semibold text-charcoal">₱{p.amount.toLocaleString()}</p>
                          <p className="text-[11px] text-text-secondary">{p.method} • Ref: {p.referenceNumber}</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          p.status === 'CONFIRMED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : p.status === 'PENDING_CONFIRMATION'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {p.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}

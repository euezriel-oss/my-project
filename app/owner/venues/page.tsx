'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { useFeedback } from '@/components/FeedbackProvider'
import { Dialog } from '@/components/Dialog'
import { Shield, Plus, Edit, MapPin, Power, PowerOff } from 'lucide-react'
import { VENUE_TYPES } from '@/lib/event-options'

interface Venue {
  id: string
  name: string
  type: string
  address: string | null
  isActive: boolean
}

export default function OwnerVenuesPage() {
  const { toast, confirm: askConfirmation } = useFeedback()
  const [venues, setVenues] = useState<Venue[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState<string>(VENUE_TYPES[0])
  const [address, setAddress] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fetchVenues = useCallback(async () => {
    try {
      const res = await fetch('/api/venues')
      const data = await res.json()
      setVenues(data.venues || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchVenues()
  }, [fetchVenues])

  const grouped = useMemo(() => {
    const groups = new Map<string, Venue[]>()
    for (const venueType of VENUE_TYPES) groups.set(venueType, [])
    for (const venue of venues) {
      const list = groups.get(venue.type) ?? []
      list.push(venue)
      groups.set(venue.type, list)
    }
    return Array.from(groups.entries()).filter(([, list]) => list.length > 0)
  }, [venues])

  const resetForm = () => {
    setName('')
    setType(VENUE_TYPES[0])
    setAddress('')
    setEditingId(null)
  }

  const openAdd = (venueType?: string) => {
    resetForm()
    if (venueType) setType(venueType)
    setModalOpen(true)
  }

  const openEdit = (venue: Venue) => {
    setEditingId(venue.id)
    setName(venue.name)
    setType(venue.type)
    setAddress(venue.address || '')
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = editingId
        ? await fetch(`/api/venues/${editingId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, type, address: address.trim() || null }),
          })
        : await fetch('/api/venues', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, type, address: address.trim() || undefined }),
          })
      if (res.ok) {
        toast(editingId ? 'Venue updated' : 'Venue added')
        setModalOpen(false)
        resetForm()
        await fetchVenues()
      } else {
        const data = await res.json()
        toast(data.error || 'Save failed', 'error')
      }
    } catch {
      toast('Error saving venue', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleActive = async (venue: Venue) => {
    if (venue.isActive) {
      const confirmed = await askConfirmation({
        title: `Deactivate ${venue.name}?`,
        description: 'It will no longer be offered on new booking requests. Existing bookings keep their venue.',
        confirmLabel: 'Deactivate',
        destructive: true,
      })
      if (!confirmed) return
    }
    try {
      const res = await fetch(`/api/venues/${venue.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !venue.isActive }),
      })
      if (res.ok) {
        toast(venue.isActive ? 'Venue deactivated' : 'Venue reactivated')
        await fetchVenues()
      } else {
        const data = await res.json()
        toast(data.error || 'Update failed', 'error')
      }
    } catch {
      toast('Error updating venue', 'error')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-teal/20" />
          <p className="mt-4 text-charcoal/60">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex-1 w-full space-y-6">
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-teal/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-semibold text-teal mb-1">
              <Shield className="w-4 h-4" />
              <span>VENUE MANAGEMENT</span>
            </div>
            <h1 className="font-serif text-3xl font-bold text-charcoal">Venues</h1>
            <p className="text-text-secondary text-sm mt-1">
              Add, edit, or deactivate the venues offered on booking requests, grouped by type.
            </p>
          </div>
          <button
            onClick={() => openAdd()}
            className="px-5 py-2.5 rounded-xl bg-teal text-white hover:bg-teal/90 font-semibold text-sm transition-all shadow-soft flex items-center space-x-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Venue</span>
          </button>
        </div>

        {grouped.map(([venueType, list]) => (
          <section key={venueType} className="bg-white rounded-2xl p-6 shadow-soft border border-teal/10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-xl font-bold text-charcoal">
                {venueType} <span className="text-sm font-normal text-text-secondary">({list.length})</span>
              </h2>
              <button
                onClick={() => openAdd(venueType)}
                className="text-xs font-semibold text-teal hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to {venueType}</span>
              </button>
            </div>
            <ul className="divide-y divide-gray-100">
              {list.map((venue) => (
                <li key={venue.id} className={`py-3 flex items-center justify-between gap-4 ${venue.isActive ? '' : 'opacity-60'}`}>
                  <div className="min-w-0">
                    <p className="font-semibold text-charcoal truncate">
                      {venue.name}
                      {!venue.isActive && (
                        <span className="ml-2 text-xs font-medium text-red-600 bg-red-50 rounded-full px-2 py-0.5">Inactive</span>
                      )}
                    </p>
                    {venue.address && (
                      <p className="text-xs text-text-secondary flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{venue.address}</span>
                      </p>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(venue)}
                      className="p-1.5 rounded-lg hover:bg-teal/10 text-teal"
                      title={`Edit ${venue.name}`}
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleToggleActive(venue)}
                      className={`p-1.5 rounded-lg ${venue.isActive ? 'hover:bg-red-50 text-red-600' : 'hover:bg-teal/10 text-teal'}`}
                      title={venue.isActive ? `Deactivate ${venue.name}` : `Reactivate ${venue.name}`}
                    >
                      {venue.isActive ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4" />}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {venues.length === 0 && (
          <div className="bg-white rounded-2xl p-12 shadow-soft border border-teal/10 text-center">
            <MapPin className="w-10 h-10 mx-auto text-teal/40 mb-3" />
            <p className="text-text-secondary text-sm">No venues yet. Add the first one to offer it on booking requests.</p>
          </div>
        )}
      </main>

      <Dialog open={modalOpen} onClose={() => { setModalOpen(false); resetForm() }} title={editingId ? 'Edit Venue' : 'Add Venue'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">Venue Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">Type *</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal bg-white"
            >
              {VENUE_TYPES.map((venueType) => (
                <option key={venueType} value={venueType}>{venueType}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={() => { setModalOpen(false); resetForm() }}
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-charcoal hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-teal text-white text-xs font-semibold hover:bg-teal/90 shadow-soft disabled:opacity-50"
            >
              {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Add Venue'}
            </button>
          </div>
        </form>
      </Dialog>
      <Footer />
    </div>
  )
}

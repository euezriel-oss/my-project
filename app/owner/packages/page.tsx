'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { useFeedback } from '@/components/FeedbackProvider'
import { Dialog } from '@/components/Dialog'
import { Shield, Plus, Edit, Trash2, Check, Sparkles, AlertCircle, Loader } from 'lucide-react'

interface PackageItem {
  id: string
  name: string
  eventType: string
  basePrice: number | null
  baseGuestCount: number
  inclusions: string
  isPlaceholder: boolean
  isActive: boolean
  photoUrl: string | null
  photoAlt: string | null
}

export default function OwnerPackagesPage() {
  const { toast, confirm: askConfirmation } = useFeedback()
  const [packages, setPackages] = useState<PackageItem[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  // Form state
  const [name, setName] = useState('')
  const [eventType, setEventType] = useState('CHURCH')
  const [basePrice, setBasePrice] = useState('')
  const [baseGuestCount, setBaseGuestCount] = useState('100')
  const [inclusionsText, setInclusionsText] = useState('')
  const [isPlaceholder, setIsPlaceholder] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [photoAltText, setPhotoAltText] = useState('')
  const [savingPhoto, setSavingPhoto] = useState(false)
  const photoPreviewRef = useRef<string | null>(null)
  const editingPackage = packages.find((pkg) => pkg.id === editingId) || null

  const clearPhotoSelection = () => {
    if (photoPreviewRef.current) { URL.revokeObjectURL(photoPreviewRef.current); photoPreviewRef.current = null }
    setPhotoFile(null)
    setPhotoPreview(null)
  }

  useEffect(() => () => {
    if (photoPreviewRef.current) URL.revokeObjectURL(photoPreviewRef.current)
  }, [])

  const handlePhotoSelection = (file: File | null) => {
    clearPhotoSelection()
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast('Package photos must be JPG, PNG, or WEBP images.', 'error')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast('Images must be 5 MB or smaller.', 'error')
      return
    }
    const url = URL.createObjectURL(file)
    photoPreviewRef.current = url
    setPhotoFile(file)
    setPhotoPreview(url)
  }

  const fetchPackages = async () => {
    try {
      const res = await fetch('/api/packages')
      const data = await res.json()
      setPackages(data.packages || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPackages()
  }, [])

  const handleSavePhoto = async () => {
    if (!editingId) return
    setSavingPhoto(true)
    try {
      const form = new FormData()
      if (photoFile) form.set('image', photoFile)
      form.set('alt', photoAltText.trim())
      const res = await fetch(`/api/packages/${editingId}/photo`, { method: 'POST', body: form })
      const data: { error?: string } | null = await res.json().catch(() => null)
      if (res.ok) {
        clearPhotoSelection()
        toast(photoFile ? 'Package photo updated.' : 'Alt text updated.')
        await fetchPackages()
      } else {
        toast(data?.error || 'Failed to update the photo.', 'error')
      }
    } catch {
      toast('Error updating the photo.', 'error')
    } finally {
      setSavingPhoto(false)
    }
  }

  const handleRemovePhoto = async () => {
    if (!editingId) return
    if (!(await askConfirmation({
      title: 'Remove this package photo?',
      description: 'The public packages page will fall back to the default styling image.',
      confirmLabel: 'Remove photo',
      destructive: true,
    }))) return
    try {
      const res = await fetch(`/api/packages/${editingId}/photo`, { method: 'DELETE' })
      if (res.ok) {
        clearPhotoSelection()
        setPhotoAltText('')
        toast('Package photo removed.')
        await fetchPackages()
      } else {
        toast('Failed to remove the photo.', 'error')
      }
    } catch {
      toast('Error removing the photo.', 'error')
    }
  }

  const handleOpenCreate = () => {
    setEditingId(null)
    clearPhotoSelection()
    setPhotoAltText('')
    setName('')
    setEventType('CHURCH')
    setBasePrice('')
    setBaseGuestCount('100')
    setInclusionsText('Inclusion 1\nInclusion 2\nInclusion 3')
    setIsPlaceholder(false)
    setModalOpen(true)
  }

  const handleOpenEdit = (pkg: PackageItem) => {
    setEditingId(pkg.id)
    clearPhotoSelection()
    setPhotoAltText(pkg.photoAlt || '')
    setName(pkg.name)
    setEventType(pkg.eventType)
    setBasePrice(pkg.basePrice !== null ? String(pkg.basePrice) : '')
    setBaseGuestCount(String(pkg.baseGuestCount))
    let incList = []
    try {
      incList = JSON.parse(pkg.inclusions)
    } catch {
      incList = [pkg.inclusions]
    }
    setInclusionsText(Array.isArray(incList) ? incList.join('\n') : incList)
    setIsPlaceholder(pkg.isPlaceholder)
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    const inclusionsArray = inclusionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)

    const payload = {
      name,
      eventType,
      basePrice: basePrice !== '' ? parseFloat(basePrice) : null,
      baseGuestCount: parseInt(baseGuestCount, 10),
      inclusions: JSON.stringify(inclusionsArray),
      isPlaceholder,
    }

    try {
      let res
      if (editingId) {
        res = await fetch(`/api/packages/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      } else {
        res = await fetch('/api/packages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      }

      if (res.ok) {
        setModalOpen(false)
        toast(editingId ? 'Package updated.' : 'Package created.')
        await fetchPackages()
      } else {
        const data: { error?: string } | null = await res.json().catch(() => null)
        toast(data?.error || 'Failed to save package.', 'error')
      }
    } catch {
      toast('Error saving package.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!(await askConfirmation({
      title: 'Deactivate this package?',
      description: 'It will no longer appear in the public package list.',
      confirmLabel: 'Deactivate',
      destructive: true,
    }))) return
    try {
      const res = await fetch(`/api/packages/${id}`, { method: 'DELETE' })
      if (res.ok) {
        toast('Package deactivated.')
        await fetchPackages()
      } else {
        const data: { error?: string } | null = await res.json().catch(() => null)
        toast(data?.error || 'Failed to deactivate package.', 'error')
      }
    } catch {
      toast('Error deleting package.', 'error')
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
              <span>CATALOG MANAGEMENT</span>
            </div>
            <h1 className="font-serif text-3xl font-bold text-charcoal">
              Event Packages Catalog
            </h1>
            <p className="text-text-secondary text-sm mt-1">
              Configure Blooms, Sparkle, Radiance, Brilliance, or create custom packages. Mark price placeholders [PLACEHOLDER] as needed.
            </p>
          </div>

          <button
            onClick={handleOpenCreate}
            className="px-5 py-2.5 rounded-xl bg-teal text-white hover:bg-teal/90 font-semibold text-sm transition-all shadow-soft flex items-center space-x-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Package</span>
          </button>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-12 text-center shadow-soft border border-teal/10">
            <Loader className="w-8 h-8 text-teal animate-spin mx-auto mb-3" />
            <p className="text-charcoal/60 text-sm">Loading packages...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {packages.map((pkg) => {
              let incs: string[] = []
              try {
                incs = JSON.parse(pkg.inclusions)
              } catch {
                incs = [pkg.inclusions]
              }

              return (
                <div
                  key={pkg.id}
                  className={`bg-white rounded-2xl p-6 shadow-soft border flex flex-col justify-between space-y-4 transition-all ${
                    pkg.isActive ? 'border-teal/20' : 'border-gray-200 opacity-60 bg-gray-50'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-teal/10 text-teal">
                          {pkg.eventType}
                        </span>
                        <h3 className="font-serif text-2xl font-bold text-charcoal mt-1">
                          {pkg.name}
                        </h3>
                      </div>
                      <div className="text-right">
                        <p className="font-serif text-xl font-bold text-teal">
                          {pkg.basePrice !== null ? `₱${pkg.basePrice.toLocaleString()}` : '[PLACEHOLDER]'}
                        </p>
                        <p className="text-[11px] text-text-secondary">Base for {pkg.baseGuestCount} pax</p>
                      </div>
                    </div>

                    {pkg.isPlaceholder && (
                      <span className="inline-block px-2.5 py-0.5 rounded text-[10px] bg-amber-100 text-amber-800 font-semibold">
                        Price Marked as Placeholder
                      </span>
                    )}

                    <div className="space-y-1 pt-2 border-t border-gray-100">
                      <p className="text-xs font-semibold text-charcoal">Key Inclusions:</p>
                      <ul
                        tabIndex={0}
                        aria-label={`Key inclusions for ${pkg.name}`}
                        className="text-xs text-text-secondary space-y-1 list-disc list-inside max-h-32 overflow-y-auto rounded focus:outline-none focus:ring-2 focus:ring-teal"
                      >
                        {incs.map((inc, i) => (
                          <li key={i} className="truncate">{inc}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                    <button
                      onClick={() => handleOpenEdit(pkg)}
                      className="px-3.5 py-2 rounded-xl bg-teal/10 text-teal hover:bg-teal hover:text-white font-semibold text-xs transition-all flex items-center space-x-1"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => handleDelete(pkg.id)}
                      className="px-3.5 py-2 rounded-xl bg-red-50 text-red-700 hover:bg-red-100 font-semibold text-xs transition-all flex items-center space-x-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Deactivate</span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>

      <Dialog
        open={modalOpen}
        onClose={() => { setModalOpen(false); clearPhotoSelection() }}
        title={editingId ? 'Edit Event Package' : 'Create New Event Package'}
        wide
      >
        <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="package-name" className="block text-xs font-semibold text-charcoal mb-1">Package Name *</label>
                  <input
                    id="package-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Blooms, Sparkle..."
                    className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="package-event-type" className="block text-xs font-semibold text-charcoal mb-1">Event Type *</label>
                  <select
                    id="package-event-type"
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal bg-white"
                  >
                    <option value="CHURCH">Church Wedding</option>
                    <option value="CIVIL">Civil Wedding</option>
                    <option value="OTHER">Other Milestone</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="package-base-price" className="block text-xs font-semibold text-charcoal mb-1">Base Price (PHP) [Leave blank for placeholder]</label>
                  <input
                    id="package-base-price"
                    type="number"
                    value={basePrice}
                    onChange={(e) => setBasePrice(e.target.value)}
                    placeholder="e.g. 150000"
                    className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                  />
                </div>

                <div>
                  <label htmlFor="package-base-guest-count" className="block text-xs font-semibold text-charcoal mb-1">Base Guest Count *</label>
                  <input
                    id="package-base-guest-count"
                    type="number"
                    value={baseGuestCount}
                    onChange={(e) => setBaseGuestCount(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="package-inclusions" className="block text-xs font-semibold text-charcoal mb-1">
                  Inclusions (One per line) *
                </label>
                <textarea
                  id="package-inclusions"
                  value={inclusionsText}
                  onChange={(e) => setInclusionsText(e.target.value)}
                  rows={6}
                  placeholder="Enter each inclusion on a separate line..."
                  className="w-full p-3 rounded-xl border border-teal/20 text-xs focus:outline-none focus:ring-2 focus:ring-teal"
                  required
                />
              </div>

              {editingId ? (
                <div className="space-y-3 rounded-xl border border-teal/10 p-4">
                  <p className="text-xs font-semibold text-charcoal">Package photo</p>
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-xl bg-gray-100 sm:w-48">
                      {photoPreview || editingPackage?.photoUrl ? (
                        <Image src={photoPreview || editingPackage?.photoUrl || ''} alt={photoAltText || 'Package photo preview'} width={280} height={200} unoptimized className="h-full w-full object-cover" />
                      ) : (
                        <span className="px-3 text-center text-[11px] text-text-secondary">No photo uploaded</span>
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <label htmlFor="package-photo" className="block text-xs font-semibold text-charcoal">Upload or replace (JPG, PNG, WEBP, max 5 MB)</label>
                      <input id="package-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => handlePhotoSelection(e.target.files?.[0] || null)} className="w-full rounded-xl border border-teal/20 p-2 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-teal/10 file:px-3 file:py-1.5 file:font-semibold file:text-teal" />
                      <label htmlFor="package-photo-alt" className="block text-xs font-semibold text-charcoal">Alt text (describes the photo)</label>
                      <input id="package-photo-alt" type="text" value={photoAltText} maxLength={300} onChange={(e) => setPhotoAltText(e.target.value)} placeholder="e.g. White roses along a church aisle" className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal" />
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button type="button" onClick={handleSavePhoto} disabled={savingPhoto} className="px-4 py-2 rounded-xl bg-teal text-white text-xs font-semibold hover:bg-teal/90 disabled:opacity-50">
                          {savingPhoto ? 'Saving…' : photoFile ? 'Upload photo' : 'Save alt text'}
                        </button>
                        {editingPackage?.photoUrl && (
                          <button type="button" onClick={handleRemovePhoto} className="px-4 py-2 rounded-xl bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100">Remove photo</button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-text-secondary">Save the package first, then reopen it to add a photo.</p>
              )}

              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="isPlaceholder"
                  checked={isPlaceholder}
                  onChange={(e) => setIsPlaceholder(e.target.checked)}
                  className="w-4 h-4 text-teal rounded border-teal/20 focus:ring-teal"
                />
                <label htmlFor="isPlaceholder" className="text-xs font-semibold text-charcoal">
                  Mark price as placeholder ([PLACEHOLDER])
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-charcoal hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-teal text-white text-xs font-semibold hover:bg-teal/90 shadow-soft flex items-center space-x-2 disabled:opacity-50"
                >
                  {submitting && <Loader className="w-4 h-4 animate-spin" />}
                  <span>{editingId ? 'Save Changes' : 'Create Package'}</span>
                </button>
              </div>
        </form>
      </Dialog>

      <Footer />
    </div>
  )
}

'use client'

import { FormEvent, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { AlertCircle, CalendarCheck, Loader2, Minus, Plus } from 'lucide-react'
import { AvailabilityCalendar } from './AvailabilityCalendar'
import { CancellationAgreementModal } from './CancellationAgreementModal'
import { FilterableCombobox } from './FilterableCombobox'
import { CITY, OCCASION_OPTIONS, VENUE_TYPES, validateCustomText } from '@/lib/event-options'

interface PackageLike { id: string; name: string; eventType: string; baseGuestCount: number; inclusions: string; basePrice: number | null }
interface AddOnOption { id: string; name: string; description: string | null; unit: string; price: number | null; isPlaceholder: boolean }
interface ReferencePhoto { file: File; preview: string }
type BookingField = 'eventDate' | 'guests' | 'venueType' | 'venue' | 'occasionCategory' | 'eventType' | 'files' | 'agreement'
type BookingErrors = Partial<Record<BookingField, string>>

export function BookingRequestForm({ mode, pkg }: { mode: 'PACKAGE' | 'CUSTOM'; pkg?: PackageLike }) {
  const router = useRouter()
  const [addOns, setAddOns] = useState<AddOnOption[]>([])
  const [selected, setSelected] = useState<Record<string, number>>({})
  const [eventDate, setEventDate] = useState('')
  const [venueType, setVenueType] = useState('')
  const [venues, setVenues] = useState<string[]>([])
  const [venue, setVenue] = useState('')
  const [guests, setGuests] = useState(pkg?.baseGuestCount || 100)
  const [occasionCategory, setOccasionCategory] = useState('')
  const [eventType, setEventType] = useState('')
  const [theme, setTheme] = useState('')
  const [notes, setNotes] = useState('')
  const [budgetRange, setBudgetRange] = useState('')
  const [decorWishes, setDecorWishes] = useState('')
  const [referencePhotos, setReferencePhotos] = useState<ReferencePhoto[]>([])
  // The live list lives in a ref as well as state: the unmount cleanup must
  // revoke the URLs the user actually selected, not the ones captured when
  // the cleanup-only effect mounted.
  const referencePhotosRef = useRef<ReferencePhoto[]>([])
  const setPhotos = (next: ReferencePhoto[]) => {
    referencePhotosRef.current = next
    setReferencePhotos(next)
  }
  const files = referencePhotos.map((photo) => photo.file)
  const [accepted, setAccepted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<BookingErrors>({})

  useEffect(() => {
    if (mode !== 'PACKAGE') return
    fetch('/api/add-ons').then((response) => response.json()).then((data) => setAddOns(data.addOns || [])).catch(() => {})
  }, [mode])

  useEffect(() => {
    if (!venueType) {
      setVenues([])
      return
    }
    const controller = new AbortController()
    fetch(`/api/venues?type=${encodeURIComponent(venueType)}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('Could not load venues')))
      .then((data: { venues?: Array<{ name: string }> }) => setVenues((data.venues || []).map((item) => item.name)))
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== 'AbortError') setVenues([])
      })
    return () => controller.abort()
  }, [venueType])

  const clearError = (field: BookingField) => setFieldErrors((current) => ({ ...current, [field]: undefined }))
  // Selecting again always starts a fresh batch: each newly chosen photo gets
  // its own object URL, every displaced URL is revoked, and the native input
  // is cleared so picking the same file again still fires onChange.
  const handlePhotoSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const chosen = Array.from(input.files || [])
    input.value = ''
    if (referencePhotosRef.current.length > 0) {
      referencePhotosRef.current.forEach((photo) => URL.revokeObjectURL(photo.preview))
    }
    setPhotos(chosen.slice(0, 6).map((file) => ({ file, preview: URL.createObjectURL(file) })))
    setFieldErrors((current) => ({ ...current, files: chosen.length > 6 ? 'Choose no more than 6 reference photos.' : undefined }))
  }
  const removePhoto = (photo: ReferencePhoto) => {
    URL.revokeObjectURL(photo.preview)
    setPhotos(referencePhotosRef.current.filter((candidate) => candidate !== photo))
  }
  const removeAllPhotos = () => {
    referencePhotosRef.current.forEach((photo) => URL.revokeObjectURL(photo.preview))
    setPhotos([])
  }
  useEffect(() => () => {
    referencePhotosRef.current.forEach((photo) => URL.revokeObjectURL(photo.preview))
  }, [])
  const toggleAddOn = (id: string) => setSelected((current) => {
    const next = { ...current }
    if (next[id]) delete next[id]
    else next[id] = 1
    return next
  })
  const bump = (id: string, delta: number) => setSelected((current) => ({ ...current, [id]: Math.max(1, Math.min(100, (current[id] || 1) + delta)) }))

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError('')
    const nextErrors: BookingErrors = {}
    if (!eventDate) nextErrors.eventDate = 'Choose an available date from the calendar.'
    if (!Number.isInteger(guests) || guests < 1 || guests > 1000) nextErrors.guests = 'Enter between 1 and 1,000 guests.'
    if (!venueType) nextErrors.venueType = 'Choose a venue type.'
    if (!venue.trim()) nextErrors.venue = 'Choose or type the venue.'
    else {
      const checked = validateCustomText(venue)
      if (!checked.ok) nextErrors.venue = checked.error
    }
    if (mode === 'CUSTOM' && !occasionCategory) nextErrors.occasionCategory = 'Choose an occasion category.'
    if (mode === 'CUSTOM' && !eventType.trim()) nextErrors.eventType = 'Choose or describe the occasion.'
    else if (mode === 'CUSTOM') {
      const checked = validateCustomText(eventType)
      if (!checked.ok) nextErrors.eventType = checked.error
    }
    if (files.some((file) => file.size > 5 * 1024 * 1024)) nextErrors.files = 'Each reference photo must be 5 MB or smaller.'
    if (!accepted) nextErrors.agreement = 'Read and accept the cancellation agreement before sending your request.'
    setFieldErrors(nextErrors)
    const firstInvalid = (['eventDate', 'guests', 'venueType', 'venue', 'occasionCategory', 'eventType', 'files', 'agreement'] as const).find((field) => nextErrors[field])
    if (firstInvalid) {
      const targetIds: Record<BookingField, string> = {
        eventDate: 'booking-event-date',
        guests: 'booking-guests',
        venueType: 'booking-venue-type',
        venue: 'booking-venue',
        occasionCategory: 'booking-occasion-category',
        eventType: 'booking-event-type',
        files: 'booking-reference-photos',
        agreement: 'cancellation-agreement-checkbox',
      }
      document.getElementById(targetIds[firstInvalid])?.focus()
      return
    }

    setSubmitting(true)
    try {
      let response: Response
      if (mode === 'PACKAGE' && pkg) {
        response = await fetch('/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'PACKAGE', packageId: pkg.id, eventType: pkg.eventType, eventDate,
            venue: venue.trim(), venueType, expectedGuestCount: guests, preferredTheme: theme,
            notes, budgetRange,
            selectedAddOns: Object.entries(selected).map(([addOnId, quantity]) => ({ addOnId, quantity })),
            agreementAccepted: true,
          }),
        })
      } else {
        const form = new FormData()
        form.set('type', 'CUSTOM')
        form.set('eventType', eventType.trim())
        form.set('occasionCategory', occasionCategory)
        form.set('eventDate', eventDate)
        form.set('venue', venue.trim())
        form.set('venueType', venueType)
        form.set('expectedGuestCount', String(guests))
        form.set('preferredTheme', theme)
        form.set('notes', notes)
        form.set('budgetRange', budgetRange)
        form.set('decorWishes', decorWishes)
        form.set('agreementAccepted', 'true')
        files.forEach((file) => form.append('referencePhotos', file))
        response = await fetch('/api/bookings', { method: 'POST', body: form })
      }
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not send your request.')
      router.push('/client/bookings?submitted=1')
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const field = (name: BookingField) => `min-h-12 w-full rounded-xl border bg-white px-3 py-2.5 text-sm outline-none transition-colors focus:border-teal focus:ring-2 focus:ring-teal/20 ${fieldErrors[name] ? 'border-coral' : 'border-teal/20'}`
  const errorProps = (name: BookingField) => ({
    'aria-invalid': Boolean(fieldErrors[name]),
    'aria-describedby': fieldErrors[name] ? `booking-${name}-error` : undefined,
  })
  const fieldError = (name: BookingField) => fieldErrors[name] ? <p id={`booking-${name}-error`} role="alert" className="mt-1.5 text-sm text-coral">{fieldErrors[name]}</p> : null

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <AvailabilityCalendar selectedDate={eventDate || null} onSelect={(date) => { setEventDate(date || ''); clearError('eventDate') }} />
      <form onSubmit={submit} noValidate className="space-y-5 rounded-2xl border border-teal/10 bg-white p-5 shadow-soft sm:p-6">
        {mode === 'PACKAGE' && pkg && <div className="rounded-xl bg-teal/5 p-4"><p className="font-serif text-lg font-bold">{pkg.name} Package</p><p className="mt-0.5 text-xs text-text-secondary">{pkg.baseGuestCount} base guests · Mr. E will confirm the total with you personally — no price is calculated here.</p></div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span id="booking-event-date-label" className="mb-1 block text-xs font-bold">Chosen date *</span>
            <div id="booking-event-date" tabIndex={-1} aria-labelledby="booking-event-date-label" aria-invalid={Boolean(fieldErrors.eventDate)} aria-describedby={fieldErrors.eventDate ? 'booking-eventDate-error' : undefined} className={`flex min-h-12 items-center gap-2 rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal/20 ${fieldErrors.eventDate ? 'border-coral' : eventDate ? 'border-teal bg-teal/5 font-semibold text-teal' : 'border-dashed border-teal/30 text-text-secondary'}`}><CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />{eventDate || 'Pick from the calendar'}</div>
            {fieldError('eventDate')}
          </div>
          <div>
            <label htmlFor="booking-guests" className="mb-1 block text-xs font-bold">Expected guests *</label>
            <input id="booking-guests" name="expectedGuestCount" type="number" min={1} max={1000} step={1} inputMode="numeric" autoComplete="off" value={guests} onChange={(event) => { setGuests(Number(event.target.value)); clearError('guests') }} className={field('guests')} disabled={submitting} {...errorProps('guests')} />
            {fieldError('guests')}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span id="booking-city-label" className="mb-1 block text-xs font-bold">City</span>
            <p aria-labelledby="booking-city-label" className="flex min-h-12 items-center rounded-xl border border-teal/20 bg-teal/5 px-3 py-2.5 text-sm font-medium">{CITY}</p>
          </div>
          <div>
            <label htmlFor="booking-venue-type" className="mb-1 block text-xs font-bold">Venue type *</label>
            <select id="booking-venue-type" name="venueType" value={venueType} onChange={(event) => { setVenueType(event.target.value); setVenue(''); setVenues([]); clearError('venueType'); clearError('venue') }} className={field('venueType')} disabled={submitting} {...errorProps('venueType')}>
              <option value="">Choose a venue type</option>
              {VENUE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
            {fieldError('venueType')}
          </div>
        </div>
        <div>
          <label htmlFor="booking-venue" className="mb-1 block text-xs font-bold">Venue *</label>
          <FilterableCombobox id="booking-venue" name="venue" value={venue} options={venues} onChange={(value) => { setVenue(value); clearError('venue') }} customNoun="venue" placeholder={venueType ? 'Choose a venue or type your own' : 'Choose a venue type first'} disabled={submitting || !venueType} className={field('venue')} {...errorProps('venue')} />
          {fieldError('venue')}
        </div>
        {mode === 'CUSTOM' && <>
          <div>
            <label htmlFor="booking-occasion-category" className="mb-1 block text-xs font-bold">Occasion category *</label>
            <select id="booking-occasion-category" name="occasionCategory" value={occasionCategory} onChange={(event) => { setOccasionCategory(event.target.value); setEventType(''); clearError('occasionCategory'); clearError('eventType') }} className={field('occasionCategory')} disabled={submitting} {...errorProps('occasionCategory')}>
              <option value="">Choose an occasion category</option>
              {Object.keys(OCCASION_OPTIONS).map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
            {fieldError('occasionCategory')}
          </div>
          <div>
            <label htmlFor="booking-event-type" className="mb-1 block text-xs font-bold">Specific occasion *</label>
            <FilterableCombobox id="booking-event-type" name="eventType" value={eventType} options={OCCASION_OPTIONS[occasionCategory] || []} onChange={(value) => { setEventType(value); clearError('eventType') }} customNoun="occasion" placeholder={occasionCategory ? 'Choose an occasion or type your own' : 'Choose an occasion category first'} disabled={submitting || !occasionCategory} className={field('eventType')} {...errorProps('eventType')} />
            {fieldError('eventType')}
          </div>
          <label className="block"><span className="mb-1 block text-xs font-bold">Budget conversation (shared with Mr. E only)</span>
            <select value={budgetRange} onChange={(event) => setBudgetRange(event.target.value)} className={field('venue')} disabled={submitting}><option value="">Prefer to discuss personally</option><option>I have a budget to share privately</option><option>I need guidance setting a budget</option><option>Keep the plan flexible for now</option></select>
          </label>
          <label className="block"><span className="mb-1 block text-xs font-bold">Decor wishes &amp; must-haves</span>
            <textarea value={decorWishes} onChange={(event) => setDecorWishes(event.target.value)} maxLength={2000} rows={3} className={`${field('venue')} resize-none`} placeholder="Tell Mr. E the mood, colors, and details you dream of…" disabled={submitting} />
          </label>
          <div>
            <label htmlFor="booking-reference-photos" className="mb-1 block text-xs font-bold">Reference photos (up to 6)</label>
            <input id="booking-reference-photos" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={handlePhotoSelection} className="min-h-12 w-full rounded-xl border border-teal/20 p-2 text-xs file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-teal/10 file:px-3 file:font-semibold file:text-teal" disabled={submitting} {...errorProps('files')} />
            {referencePhotos.length > 0 && <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-teal">
              <span aria-live="polite">{referencePhotos.length} of 6 photos ready · {(referencePhotos.reduce((total, photo) => total + photo.file.size, 0) / (1024 * 1024)).toFixed(2)} MB total · JPG, PNG, WEBP, or GIF up to 5 MB each</span>
              <button type="button" onClick={removeAllPhotos} disabled={submitting} className="min-h-11 rounded-lg border border-coral/30 px-3 font-semibold text-coral hover:bg-coral/5">Remove all</button>
            </div>}
            {referencePhotos.length > 0 && <ul aria-label="Selected reference photos" className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {referencePhotos.map((photo) => <li key={photo.preview} className="overflow-hidden rounded-xl border border-teal/15 bg-white">
                <Image src={photo.preview} alt={`Preview of ${photo.file.name}`} width={180} height={120} unoptimized className="h-24 w-full object-cover" />
                <div className="p-2">
                  <p className="truncate text-[11px] font-medium" title={photo.file.name}>{photo.file.name}</p>
                  <p className="mt-0.5 text-[10px] text-text-secondary">{(photo.file.size / (1024 * 1024)).toFixed(2)} MB</p>
                  <button type="button" onClick={() => removePhoto(photo)} disabled={submitting} aria-label={`Remove ${photo.file.name}`} className="mt-1 min-h-11 w-full rounded-lg border border-coral/30 px-2 text-xs font-semibold text-coral hover:bg-coral/5">Remove</button>
                </div>
              </li>)}
            </ul>}
            {fieldError('files')}
          </div>
        </>}
        {mode === 'PACKAGE' && <>
          <label className="block"><span className="mb-1 block text-xs font-bold">Preferred theme / colors</span>
            <input value={theme} onChange={(event) => setTheme(event.target.value)} maxLength={120} autoComplete="off" className={field('venue')} placeholder="e.g. Sage green & cream, rustic elegance" disabled={submitting} />
          </label>
          {addOns.length > 0 && <fieldset><legend className="mb-2 text-xs font-bold">Optional add-ons</legend>
            <div className="grid gap-2 sm:grid-cols-2">{addOns.map((addOn) => {
              const quantity = selected[addOn.id]
              return <div key={addOn.id} className={`rounded-xl border p-3 ${quantity ? 'border-teal bg-teal/5' : 'border-teal/15'}`}>
                <button type="button" onClick={() => toggleAddOn(addOn.id)} aria-pressed={Boolean(quantity)} className="flex min-h-11 w-full items-center justify-between gap-2 text-left" disabled={submitting}>
                  <span><span className="block text-sm font-semibold">{addOn.name}</span><span className="text-[11px] text-text-secondary">{addOn.price !== null ? `₱${addOn.price.toLocaleString()} · ${addOn.unit}` : `Price on inquiry · ${addOn.unit}`}</span></span>
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${quantity ? 'bg-teal text-white' : 'border border-gray-300'}`} aria-hidden="true">{quantity && <Minus className="h-3 w-3" />}</span>
                </button>
                {quantity !== undefined && <div className="mt-2 flex items-center gap-2"><button type="button" onClick={() => bump(addOn.id, -1)} className="flex h-11 w-11 items-center justify-center rounded border" aria-label={`Fewer ${addOn.name}`}><Minus className="h-4 w-4" aria-hidden="true" /></button><span className="min-w-5 text-center text-xs font-bold" aria-live="polite">{quantity}</span><button type="button" onClick={() => bump(addOn.id, 1)} className="flex h-11 w-11 items-center justify-center rounded border" aria-label={`More ${addOn.name}`}><Plus className="h-4 w-4" aria-hidden="true" /></button></div>}
              </div>
            })}</div>
          </fieldset>}
          <label className="block"><span className="mb-1 block text-xs font-bold">Notes for Mr. E</span>
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={2000} rows={2} className={`${field('venue')} resize-none`} placeholder="Special requests, timings, anything else…" disabled={submitting} />
          </label>
        </>}
        <CancellationAgreementModal accepted={accepted} error={fieldErrors.agreement} onAccept={() => { setAccepted(true); clearError('agreement') }} />
        {formError && <p className="flex items-start gap-2 rounded-xl border border-coral/30 bg-coral/10 p-3 text-sm font-medium text-coral" role="alert"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{formError}</p>}
        <button type="submit" disabled={submitting} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal px-5 py-3.5 font-semibold text-white shadow-soft transition-colors hover:bg-teal/90 disabled:opacity-50">
          {submitting ? <><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />Sending your request…</> : 'Send booking request to Mr. E'}
        </button>
        <p className="text-center text-[11px] text-text-secondary">Your date is held only after Mr. E approves. Pending requests do not block the date for others.</p>
      </form>
    </div>
  )
}

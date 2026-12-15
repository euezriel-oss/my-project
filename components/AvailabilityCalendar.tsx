'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarCheck, Check, ChevronLeft, ChevronRight, Clock, Loader2, LockKeyhole, X } from 'lucide-react'

interface Availability {
  today: string
  unavailableDates: string[]
  blockedDates: Array<{ date: string; reason?: string | null }>
  ownBookings: Array<{ id: string; eventDate: string; status: string }>
}

export function AvailabilityCalendar({ selectedDate, onSelect, onMonthChange, allowPast = false, selectUnavailable = false, scheduleLegend = false, className = '' }: { selectedDate?: string | null; onSelect?: (date: string | null) => void; onMonthChange?: (month: string) => void; allowPast?: boolean; selectUnavailable?: boolean; scheduleLegend?: boolean; className?: string }) {
  const [month, setMonth] = useState(() => selectedDate?.slice(0, 7) || new Date().toISOString().slice(0, 7))
  const [data, setData] = useState<Availability | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`/api/availability?month=${month}`, { cache: 'no-store' })
      if (!response.ok) throw new Error('Availability could not be loaded.')
      setData(await response.json())
    } catch {
      setError('Availability could not be refreshed. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [month])
  useEffect(() => { load() }, [load])
  useEffect(() => { onMonthChange?.(month) }, [month, onMonthChange])
  const move = (amount: number) => {
    const [year, mon] = month.split('-').map(Number)
    setMonth(new Date(Date.UTC(year, mon - 1 + amount, 1)).toISOString().slice(0, 7))
  }
  const cells = useMemo(() => {
    const [year, mon] = month.split('-').map(Number)
    const count = new Date(Date.UTC(year, mon, 0)).getUTCDate()
    const first = new Date(Date.UTC(year, mon - 1, 1)).getUTCDay()
    return [...Array(first).fill(null), ...Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`)] as Array<string | null>
  }, [month])
  const label = new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const unavailable = new Set(data?.unavailableDates || [])
  const blocked = new Map((data?.blockedDates || []).map((item) => [item.date, item.reason]))
  const own = new Map((data?.ownBookings || []).map((item) => [item.eventDate, item.status]))

  return (
    <section className={`rounded-2xl border border-teal/10 bg-white p-2 shadow-soft sm:p-6 ${className}`} aria-label="Event date availability">
      <div className="mb-5 flex items-center justify-between gap-2 px-2 pt-2 sm:gap-3 sm:px-0 sm:pt-0">
        <div>
          <h2 className="font-serif text-2xl font-bold">{label}</h2>
          <p className="mt-1 text-xs text-text-secondary">One approved event per date. Pending requests remain open.</p>
        </div>
        <div className="flex shrink-0 gap-1">
          <button type="button" onClick={() => move(-1)} className="flex h-11 w-11 items-center justify-center rounded-lg border border-teal/15 hover:bg-background" aria-label="Previous month"><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
          <button type="button" onClick={() => move(1)} className="flex h-11 w-11 items-center justify-center rounded-lg border border-teal/15 hover:bg-background" aria-label="Next month"><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-0 text-center text-[10px] font-bold uppercase text-text-secondary sm:gap-2" aria-hidden="true">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <div key={day} className="py-2">{day}</div>)}
      </div>
      {/* No opacity dimming while refreshing: a half-transparent grid drops the
          day labels below AA contrast. The live region below carries the state. */}
      <div className="grid grid-cols-7 gap-0 sm:gap-2" aria-busy={loading}>
        {cells.map((date, index) => {
          if (!date) return <div key={`blank-${index}`} aria-hidden="true" />
          const past = Boolean(data && date < data.today)
          const booked = unavailable.has(date)
          const isBlocked = blocked.has(date)
          const disabled = !selectUnavailable && (booked || isBlocked || (!allowPast && past))
          const ownStatus = own.get(date)
          const status = booked ? 'Booked' : isBlocked ? 'Blocked' : ownStatus === 'PENDING' ? 'Pending' : past && !allowPast ? 'Past' : 'Open'
          const statusDescription = booked ? 'unavailable, approved event' : isBlocked ? `unavailable, ${blocked.get(date) || 'blocked by Mr. E'}` : ownStatus === 'PENDING' ? 'your pending request' : past && !allowPast ? 'unavailable, past date' : 'available'
          const fullDate = new Date(`${date}T00:00:00Z`).toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
          return (
            <button
              key={date}
              type="button"
              disabled={disabled || !onSelect}
              onClick={() => onSelect?.(selectedDate === date ? null : date)}
              // Visible text ("3 Open") must appear verbatim in the accessible
              // name (WCAG 2.5.3), so it leads the label; the full date follows.
              aria-label={`${Number(date.slice(-2))} ${status}: ${fullDate}, ${statusDescription}${selectedDate === date ? ', selected' : ''}`}
              aria-pressed={selectedDate === date}
              title={isBlocked ? blocked.get(date) || 'Blocked by Mr. E' : booked ? 'An approved event already occupies this date' : ownStatus ? `Your ${ownStatus.toLowerCase()} request` : past ? 'Past date' : 'Available'}
              className={`relative flex min-h-14 min-w-0 flex-col items-center justify-center rounded-lg border px-0.5 py-1 text-sm font-semibold sm:min-h-16 ${selectedDate === date ? 'border-teal bg-teal text-white ring-2 ring-teal/20' : booked ? 'border-coral/20 bg-coral/10 text-coral' : isBlocked ? 'border-gray-200 bg-gray-100 text-gray-500' : ownStatus === 'PENDING' ? 'border-amber-500 bg-amber-50 text-amber-950' : past && !allowPast ? 'border-transparent text-gray-400' : 'border-teal/10 bg-emerald-50/60 text-emerald-950 hover:border-teal hover:bg-teal/10'} disabled:cursor-not-allowed`}
            >
              <span>{Number(date.slice(-2))}</span>
              {/* Real whitespace between the two spans: JSX strips it, and a
                  "1Open" text run breaks WCAG 2.5.3 label-in-name. In a flex
                  column a whitespace-only text node renders no box. */}
              {' '}
              <span className={`mt-0.5 block text-[8px] font-semibold leading-none sm:text-[10px] ${selectedDate === date ? 'text-white' : ''}`}>{status}</span>
              {ownStatus === 'PENDING' && <span className={`absolute right-1 top-1 h-2.5 w-2.5 rounded-full ${selectedDate === date ? 'bg-white' : 'bg-amber-600'}`} aria-hidden="true" />}
            </button>
          )
        })}
      </div>
      {onSelect && (
        <div className="mt-3 flex items-center justify-between gap-2 px-2 sm:px-0">
          <p className="text-xs text-text-secondary" aria-live="polite">
            {selectedDate ? `Selected: ${selectedDate}` : 'No date selected'}
          </p>
          <button
            type="button"
            onClick={() => onSelect?.(null)}
            disabled={!selectedDate}
            className="min-h-11 shrink-0 rounded-lg border border-teal/20 px-3 text-xs font-semibold text-teal transition-colors hover:bg-teal/5 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Clear date
          </button>
        </div>
      )}
      <div aria-live="polite">
        {loading && <p className="mt-3 flex items-center px-2 text-xs text-text-secondary"><Loader2 className="mr-1 h-3 w-3 animate-spin motion-reduce:animate-none" aria-hidden="true" />Refreshing availability…</p>}
      </div>
      {error && <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-coral/5 p-3 text-xs text-coral" role="alert"><span>{error}</span><button type="button" onClick={load} className="min-h-11 shrink-0 rounded-lg border border-coral/30 px-3 font-semibold">Try again</button></div>}
      {scheduleLegend ? <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-teal/10 px-2 pt-4 text-[11px] text-text-secondary sm:px-0" aria-label="Schedule status legend">
        <span className="flex items-center gap-1.5"><CalendarCheck className="h-3.5 w-3.5 text-coral" aria-hidden="true" />Approved</span>
        <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />Pending</span>
        <span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-blue-800" aria-hidden="true" />Completed</span>
        <span className="flex items-center gap-1.5"><X className="h-3.5 w-3.5 text-red-800" aria-hidden="true" />Cancelled</span>
        <span className="flex items-center gap-1.5"><LockKeyhole className="h-3.5 w-3.5 text-gray-500" aria-hidden="true" />Blocked</span>
      </div> : <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-teal/10 px-2 pt-4 text-[11px] text-text-secondary sm:px-0">
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-emerald-600" aria-hidden="true" />Open</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-coral" aria-hidden="true" />Approved event</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-gray-500" aria-hidden="true" />Blocked / past</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-amber-600" aria-hidden="true" />Your pending request</span>
      </div>}
    </section>
  )
}

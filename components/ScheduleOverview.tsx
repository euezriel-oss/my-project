'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { CalendarDays, Check, Eye, LockKeyhole, MapPin, Unlock, Users } from 'lucide-react'
import { AvailabilityCalendar } from './AvailabilityCalendar'
import { LoadingCard, StatusBadge } from './PortalShell'

export interface EventItem { id: string; eventType: string; eventDate: string; venue: string; status: string; expectedGuestCount: number; preferredTheme?: string | null; package?: { name: string } | null; client: { firstName: string; lastName: string } }
interface Availability { today: string; blockedDates: Array<{ date: string; reason?: string | null }>; unavailableDates: string[] }
interface CompletionFeedback { text: string; error: boolean }

export async function completeEvent(id: string) {
  const response = await fetch(`/api/bookings/${id}/complete`, { method: 'POST' })
  const data = await response.json().catch(() => null) as { error?: string } | null
  if (!response.ok) throw new Error(data?.error || 'Failed to mark event as completed.')
}

export function ScheduleEventCard({ event, base, role, today, completing, feedback, onComplete }: {
  event: EventItem
  base: string
  role: 'MASTER_ADMIN' | 'SUB_ADMIN'
  today?: string
  completing: boolean
  feedback: CompletionFeedback | null
  onComplete: (id: string) => void
}) {
  const canComplete = role === 'MASTER_ADMIN' && event.status === 'APPROVED' && Boolean(today && event.eventDate < today)
  return <article className="rounded-xl border border-teal/10 bg-background p-4">
    <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-serif text-lg font-bold">{event.package?.name || 'Custom event'} · {event.eventType}</h3><p className="mt-1 text-xs text-text-secondary">{event.client.firstName} {event.client.lastName}</p></div><StatusBadge status={event.status} /></div>
    <div className="mt-3 space-y-1.5 text-xs text-text-secondary"><p className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-teal" />{event.eventDate}</p><p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-teal" />{event.venue}</p><p className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-teal" />{event.expectedGuestCount} guests</p></div>
    <Link href={`${base}/bookings/${event.id}`} className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border border-teal/25 py-2 text-xs font-semibold text-teal"><Eye className="h-3.5 w-3.5" />View event details</Link>
    {canComplete && <button type="button" onClick={() => onComplete(event.id)} disabled={completing} aria-busy={completing} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-teal px-3 py-2 text-xs font-semibold text-teal disabled:cursor-wait disabled:opacity-60"><Check className="h-3.5 w-3.5" aria-hidden="true" />Event passed: mark as completed</button>}
    {feedback && <p className={`mt-2 text-xs ${feedback.error ? 'text-coral' : 'text-teal'}`} role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
  </article>
}

export function ScheduleOverview({ role, calendarOnly = false }: { role: 'MASTER_ADMIN' | 'SUB_ADMIN'; calendarOnly?: boolean }) {
  const [events, setEvents] = useState<EventItem[]>([])
  const [availability, setAvailability] = useState<Availability | null>(null)
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7))
  const [selected, setSelected] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [completingId, setCompletingId] = useState<string | null>(null)
  const [completionFeedback, setCompletionFeedback] = useState<(CompletionFeedback & { id: string }) | null>(null)
  const base = role === 'SUB_ADMIN' ? '/sub-admin' : '/owner'
  const load = useCallback(async () => {
    const [bookingResponse, availabilityResponse] = await Promise.all([fetch('/api/bookings', { cache: 'no-store' }), fetch(`/api/availability?month=${month}`, { cache: 'no-store' })])
    if (bookingResponse.ok) setEvents((await bookingResponse.json()).bookings || [])
    if (availabilityResponse.ok) setAvailability(await availabilityResponse.json())
    setLoading(false)
  }, [month])
  useEffect(() => { load() }, [load])
  const changeBlock = async (block: boolean) => {
    if (!selected) return
    setMessage('')
    const response = await fetch(block ? '/api/blocked-dates' : `/api/blocked-dates?date=${selected}`, { method: block ? 'POST' : 'DELETE', ...(block ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date: selected, reason }) } : {}) })
    const data = await response.json()
    setMessage(response.ok ? block ? 'Date blocked. New requests can no longer select it.' : 'Date reopened for requests.' : data.error)
    if (response.ok) { setReason(''); await load() }
  }
  const handleComplete = async (id: string) => {
    setCompletingId(id)
    setCompletionFeedback(null)
    try {
      await completeEvent(id)
      setCompletionFeedback({ id, text: 'Event marked as completed.', error: false })
      await load()
    } catch (error) {
      setCompletionFeedback({ id, text: error instanceof Error ? error.message : 'Failed to mark event as completed.', error: true })
    } finally {
      setCompletingId(null)
    }
  }
  if (loading) return <LoadingCard label="Loading event schedule…" />
  const monthEvents = events.filter((event) => event.eventDate.startsWith(month))
  const dayEvents = events.filter((event) => event.eventDate === selected)
  const blocked = availability?.blockedDates.find((item) => item.date === selected)
  const upcoming = events.filter((event) => event.status === 'APPROVED').slice(0, 8)
  const eventCard = (event: EventItem) => <ScheduleEventCard key={event.id} event={event} base={base} role={role} today={availability?.today} completing={completingId === event.id} feedback={completionFeedback?.id === event.id ? completionFeedback : null} onComplete={handleComplete} />

  return <div className="space-y-6">
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <AvailabilityCalendar selectedDate={selected} onSelect={role === 'MASTER_ADMIN' ? setSelected : undefined} onMonthChange={setMonth} allowPast={role === 'MASTER_ADMIN'} selectUnavailable={role === 'MASTER_ADMIN'} scheduleLegend />
      </div>
      <aside className="rounded-2xl border border-teal/10 bg-white p-5 shadow-soft">
        <h2 className="font-serif text-2xl font-bold">{selected || 'Schedule notes'}</h2>
        {role === 'SUB_ADMIN' ? <p className="mt-3 text-sm leading-relaxed text-text-secondary">This calendar is read-only. Approved and completed events are listed below. Contact Mr. E for schedule changes.</p> : selected ? <div className="mt-4 space-y-4">{blocked ? <div className="rounded-xl bg-gray-100 p-4 text-sm"><p className="font-semibold">Date blocked</p><p className="mt-1 text-xs text-text-secondary">{blocked.reason || 'No reason supplied'}</p></div> : <><label className="block text-xs font-semibold">Reason for blocking (optional)<textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={2} className="mt-1 w-full rounded-lg border border-teal/20 p-2 text-sm" placeholder="Maintenance, personal leave…" /></label><button onClick={() => changeBlock(true)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-charcoal px-4 py-2.5 text-sm font-semibold text-white"><LockKeyhole className="h-4 w-4" />Block this date</button></>}{blocked && <button onClick={() => changeBlock(false)} className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal px-4 py-2.5 text-sm font-semibold text-teal"><Unlock className="h-4 w-4" />Unblock this date</button>}{message && <p className="text-xs text-teal" role="status">{message}</p>}</div> : <p className="mt-3 text-sm text-text-secondary">Select a date to inspect events or block availability. Approved dates cannot be blocked.</p>}
        {selected && <div className="mt-5 space-y-3">{dayEvents.length ? dayEvents.map(eventCard) : <p className="text-xs text-text-secondary">No requests on this date.</p>}</div>}
      </aside>
    </div>
    {!calendarOnly && <section><h2 className="mb-4 font-serif text-2xl font-bold">Upcoming approved events</h2>{upcoming.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{upcoming.map(eventCard)}</div> : <p className="rounded-2xl bg-white p-8 text-center text-sm text-text-secondary">No upcoming approved events.</p>}</section>}
    {calendarOnly && <section><h2 className="mb-4 font-serif text-2xl font-bold">Events this month</h2>{monthEvents.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{monthEvents.map(eventCard)}</div> : <p className="rounded-2xl bg-white p-8 text-center text-sm text-text-secondary">No events in this month.</p>}</section>}
  </div>
}

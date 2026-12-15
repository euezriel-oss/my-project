import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AvailabilityCalendar } from '@/components/AvailabilityCalendar'
import { StatusBadge } from '@/components/PortalShell'
import * as schedule from '@/components/ScheduleOverview'

const approvedEvent = {
  id: 'booking-1',
  eventType: 'Wedding',
  eventDate: '2026-11-30',
  venue: 'Garden venue',
  status: 'APPROVED',
  expectedGuestCount: 100,
  preferredTheme: null,
  package: { name: 'Classic' },
  client: { firstName: 'Ada', lastName: 'Santos' },
}

function renderEventCard(overrides: Record<string, unknown> = {}) {
  const Card = schedule.ScheduleEventCard
  expect(Card).toBeTypeOf('function')
  if (typeof Card !== 'function') return ''
  return renderToStaticMarkup(<Card
    event={approvedEvent}
    base="/owner"
    role="MASTER_ADMIN"
    today="2026-12-04"
    completing={false}
    feedback={null}
    onComplete={() => {}}
    {...overrides}
  />)
}

afterEach(() => vi.unstubAllGlobals())

describe('owner schedule status labels', () => {
  it('renders COMPLETED as exactly Completed', () => {
    const markup = renderToStaticMarkup(<StatusBadge status="COMPLETED" />)
    expect(markup).toContain('>Completed</span>')
    expect(markup).not.toContain('COMPLETED')
  })

  it('provides text and icons for every owner schedule legend status', () => {
    const markup = renderToStaticMarkup(<AvailabilityCalendar scheduleLegend />)
    for (const label of ['Approved', 'Pending', 'Completed', 'Cancelled', 'Blocked']) {
      expect(markup).toContain(`>${label}</span>`)
    }
    const legend = markup.slice(markup.indexOf('aria-label="Schedule status legend"'))
    expect(legend).toContain('<svg')
    expect(legend).toContain('aria-hidden="true"')
  })
})

describe('past approved event completion', () => {
  it('offers the exact one-click action to a master admin for a past approved event', () => {
    expect(renderEventCard()).toContain('Event passed: mark as completed')
  })

  it('does not offer completion for future, non-approved, or sub-admin events', () => {
    expect(renderEventCard({ today: '2026-11-30' })).not.toContain('Event passed: mark as completed')
    expect(renderEventCard({ event: { ...approvedEvent, status: 'PENDING' } })).not.toContain('Event passed: mark as completed')
    expect(renderEventCard({ role: 'SUB_ADMIN' })).not.toContain('Event passed: mark as completed')
  })

  it('posts once to the existing booking completion endpoint', async () => {
    expect(schedule.completeEvent).toBeTypeOf('function')
    if (typeof schedule.completeEvent !== 'function') return
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ booking: { ...approvedEvent, status: 'COMPLETED' } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
    vi.stubGlobal('fetch', fetchMock)

    await schedule.completeEvent('booking-1')

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/api/bookings/booking-1/complete', { method: 'POST' })
  })
})

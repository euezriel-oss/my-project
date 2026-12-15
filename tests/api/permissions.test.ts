import { beforeEach, describe, expect, it } from 'vitest'
import { GET as listBookings, POST as submitBooking } from '@/app/api/bookings/route'
import { GET as bookingDetail } from '@/app/api/bookings/[id]/route'
import { POST as approveBooking } from '@/app/api/bookings/[id]/approve/route'
import { POST as cancelBooking } from '@/app/api/bookings/[id]/cancel/route'
import { GET as schedule } from '@/app/api/schedule/route'
import { GET as dashboard } from '@/app/api/owner/dashboard/route'
import { GET as inventory } from '@/app/api/owner/inventory/route'
import { GET as preparation } from '@/app/api/owner/preparation/route'
import { GET as reports } from '@/app/api/reports/route'
import { GET as settings } from '@/app/api/settings/route'
import { GET as listSubAdmins } from '@/app/api/sub-admins/route'
import { GET as listPayments, POST as submitPayment } from '@/app/api/payments/route'
import { POST as confirmPayment } from '@/app/api/payments/[id]/confirm/route'
import { GET as listReceipts } from '@/app/api/receipts/route'
import { GET as listThreads, POST as createThread } from '@/app/api/chat/route'
import { GET as threadDetail } from '@/app/api/chat/[id]/route'
import { POST as confirmDetails } from '@/app/api/chat/[id]/confirm/route'
import { POST as submitRating, GET as listRatings } from '@/app/api/ratings/route'
import { PATCH as updateRating } from '@/app/api/ratings/[id]/route'
import { actAs, anonymous, createBooking, createPackage, createUser, prisma, request, resetDatabase, routeParams } from '../api-helpers'

const SUB_ADMIN_DTO_KEYS = ['client', 'eventDate', 'eventType', 'expectedGuestCount', 'id', 'package', 'preferredTheme', 'status', 'venue'].sort()

describe('sub-admin schedule and booking DTOs', () => {
  let staff: Awaited<ReturnType<typeof createUser>>
  let client: Awaited<ReturnType<typeof createUser>>

  beforeEach(async () => {
    await resetDatabase()
    staff = await createUser('SUB_ADMIN')
    client = await createUser('CLIENT')
  })

  it('returns only approved or completed events with the exact allowed fields', async () => {
    const pkg = await createPackage(null)
    const approved = await createBooking(client.id, {
      packageId: pkg.id,
      status: 'APPROVED',
      totalPrice: 20000,
      remainingBalance: 20000,
    })
    await createBooking(client.id, { status: 'PENDING' })
    await createBooking(client.id, { status: 'REJECTED' })

    actAs(staff)
    const scheduleResponse = await schedule(request('/api/schedule'))
    expect(scheduleResponse.status).toBe(200)
    const scheduleData = await scheduleResponse.json()
    expect(scheduleData.bookings).toHaveLength(1)
    expect(Object.keys(scheduleData.bookings[0]).sort()).toEqual(SUB_ADMIN_DTO_KEYS)
    expect(scheduleData.bookings[0].id).toBe(approved.id)
    expect(JSON.stringify(scheduleData.bookings[0])).not.toContain('20000')
    expect(JSON.stringify(scheduleData.bookings[0])).not.toContain(client.email)
    expect(scheduleData.maxEventsPerDay).toBe(1)

    const listResponse = await listBookings(request('/api/bookings'))
    const listData = await listResponse.json()
    expect(listData.bookings).toHaveLength(1)
    expect(Object.keys(listData.bookings[0]).sort()).toEqual(SUB_ADMIN_DTO_KEYS)

    const detailResponse = await bookingDetail(request(`/api/bookings/${approved.id}`), routeParams(approved.id))
    expect(detailResponse.status).toBe(200)
    const detailData = await detailResponse.json()
    expect(Object.keys(detailData.booking).sort()).toEqual(SUB_ADMIN_DTO_KEYS)
    expect(detailData.booking).not.toHaveProperty('payments')
  })

  it('denies sub-admins pending event details and owner-only routes', async () => {
    const pending = await createBooking(client.id, { status: 'PENDING' })
    actAs(staff)
    expect((await bookingDetail(request(`/api/bookings/${pending.id}`), routeParams(pending.id))).status).toBe(403)

    const ownerOnly = [
      () => dashboard(),
      () => inventory(request('/api/owner/inventory')),
      () => preparation(request('/api/owner/preparation')),
      () => reports(request('/api/reports?type=bookings')),
      () => settings(),
      () => listSubAdmins(),
    ]
    for (const call of ownerOnly) expect((await call()).status).toBe(403)
    anonymous()
    for (const call of ownerOnly) expect((await call()).status).toBe(401)
  })

  it('denies sub-admins payment, chat, and rating actions', async () => {
    const booking = await createBooking(client.id, { status: 'APPROVED', totalPrice: 10000 })
    const payment = await prisma.payment.create({ data: { bookingId: booking.id, amount: 1000, method: 'GCASH', referenceNumber: 'REF-SUB' } })
    const thread = await prisma.chatThread.create({ data: { clientId: client.id, bookingId: booking.id } })
    const rating = await prisma.rating.create({ data: { bookingId: booking.id, clientId: client.id, score: 5 } })

    actAs(staff)
    expect((await listPayments(request('/api/payments'))).status).toBe(403)
    expect((await submitPayment(request('/api/payments', 'POST', { bookingId: booking.id, amount: 100, method: 'GCASH', referenceNumber: 'X' }))).status).toBe(403)
    expect((await confirmPayment(request(`/api/payments/${payment.id}/confirm`, 'POST', {}), routeParams(payment.id))).status).toBe(403)
    expect((await listReceipts()).status).toBe(403)
    expect((await listThreads()).status).toBe(403)
    expect((await createThread(request('/api/chat', 'POST', { bookingId: booking.id }))).status).toBe(403)
    expect((await threadDetail(request(`/api/chat/${thread.id}`), routeParams(thread.id))).status).toBe(403)
    expect((await confirmDetails(request(`/api/chat/${thread.id}/confirm`, 'POST', {}), routeParams(thread.id))).status).toBe(403)
    expect((await submitRating(request('/api/ratings', 'POST', { bookingId: booking.id, score: 5 }))).status).toBe(403)
    expect((await updateRating(request(`/api/ratings/${rating.id}`, 'PATCH', { isPublic: true }), routeParams(rating.id))).status).toBe(403)
    expect((await approveBooking(request(`/api/bookings/${booking.id}/approve`, 'POST', {}), routeParams(booking.id))).status).toBe(403)
    expect((await cancelBooking(request(`/api/bookings/${booking.id}/cancel`, 'POST', {}), routeParams(booking.id))).status).toBe(403)
    expect((await listRatings()).status).toBe(200)
    expect((await listRatings()).headers.get('content-type')).toContain('application/json')
  })

  it('isolates client data from other clients', async () => {
    const other = await createUser('CLIENT')
    const booking = await createBooking(client.id, { status: 'APPROVED' })
    await prisma.receipt.create({ data: { bookingId: booking.id, receiptNumber: 'EG-TEST-0001', amount: 500, remainingBalance: 500, issuedBy: other.id } })

    actAs(other)
    expect((await bookingDetail(request(`/api/bookings/${booking.id}`), routeParams(booking.id))).status).toBe(403)
    const { receipts } = await (await listReceipts()).json()
    expect(receipts).toHaveLength(0)
    const { payments } = await (await listPayments(request('/api/payments'))).json()
    expect(payments).toHaveLength(0)
    const { bookings } = await (await listBookings(request('/api/bookings'))).json()
    expect(bookings).toHaveLength(0)
  })

  it('blocks anonymous booking creation and unknown packages', async () => {
    const pkg = await createPackage(null)
    anonymous()
    expect((await submitBooking(request('/api/bookings', 'POST', {
      type: 'PACKAGE', packageId: pkg.id, eventType: 'Wedding', eventDate: '2030-01-01', venue: 'Test Hall', venueType: 'Other', expectedGuestCount: 10, agreementAccepted: true, selectedAddOns: [],
    }))).status).toBe(401)

    const client = await createUser('CLIENT')
    actAs(client)
    expect((await submitBooking(request('/api/bookings', 'POST', {
      type: 'PACKAGE', packageId: 'does-not-exist', eventType: 'Wedding', eventDate: '2030-01-01', venue: 'Test Hall', venueType: 'Other', expectedGuestCount: 10, agreementAccepted: true, selectedAddOns: [],
    }))).status).toBe(400)
  })
})

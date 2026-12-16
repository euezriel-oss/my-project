import { readFile } from 'node:fs/promises'
import { beforeEach, describe, expect, it } from 'vitest'
import { POST as submitBooking } from '@/app/api/bookings/route'
import { PATCH as patchBooking } from '@/app/api/bookings/[id]/route'
import { POST as approveBooking } from '@/app/api/bookings/[id]/approve/route'
import { POST as rejectBooking } from '@/app/api/bookings/[id]/reject/route'
import { POST as cancelBooking } from '@/app/api/bookings/[id]/cancel/route'
import { POST as completeBooking } from '@/app/api/bookings/[id]/complete/route'
import { POST as submitPayment } from '@/app/api/payments/route'
import { POST as confirmPayment } from '@/app/api/payments/[id]/confirm/route'
import { GET as listReceipts } from '@/app/api/receipts/route'
import { POST as confirmDetails } from '@/app/api/chat/[id]/confirm/route'
import { POST as submitRating } from '@/app/api/ratings/route'
import { PATCH as replyToRating } from '@/app/api/ratings/[id]/route'
import { privateUploadPath } from '@/lib/uploads'
import { actAs, createBooking, createPackage, createUser, formRequest, futureDate, prisma, request, resetDatabase, routeParams } from '../api-helpers'

describe('package booking workflow', () => {
  let owner: Awaited<ReturnType<typeof createUser>>
  let client: Awaited<ReturnType<typeof createUser>>

  beforeEach(async () => {
    await resetDatabase()
    owner = await createUser('MASTER_ADMIN')
    client = await createUser('CLIENT')
  })

  it('runs a complete package request from quote through rating', async () => {
    const pkg = await createPackage(null)
    const addOn = await prisma.addOn.create({ data: { name: 'Extra florals', price: null, unit: 'per arrangement' } })

    actAs(client)
    const createdResponse = await submitBooking(request('/api/bookings', 'POST', {
      type: 'PACKAGE',
      packageId: pkg.id,
      eventType: 'Anniversary',
      eventDate: futureDate(45),
      venue: 'Test Hall',
      venueType: 'Other',
      expectedGuestCount: 80,
      preferredTheme: 'Garden',
      agreementAccepted: true,
      selectedAddOns: [{ addOnId: addOn.id, quantity: 2 }],
    }))
    expect(createdResponse.status).toBe(201)
    const { booking } = await createdResponse.json()
    expect(booking.totalPrice).toBeNull()
    expect(booking.remainingBalance).toBeNull()

    const stored = await prisma.booking.findUnique({
      where: { id: booking.id },
      include: { addOns: true, chatThread: true, cancellationAgreement: true },
    })
    expect(stored?.addOns).toHaveLength(1)
    expect(stored?.chatThread?.type).toBe('BOOKING')
    expect(stored?.cancellationAgreement?.amount).toBe(2000)

    const confirmResponse = await confirmDetails(request(`/api/chat/${stored?.chatThread?.id}/confirm`, 'POST', {}), routeParams(stored?.chatThread?.id as string))
    expect(confirmResponse.status).toBe(200)
    expect((await confirmResponse.json()).snapshot.package).toBe(pkg.name)

    actAs(owner)
    const quotedResponse = await patchBooking(request(`/api/bookings/${booking.id}`, 'PATCH', { totalPrice: 10000 }), routeParams(booking.id))
    expect(quotedResponse.status).toBe(200)

    const approveResponse = await approveBooking(request(`/api/bookings/${booking.id}/approve`, 'POST', {}), routeParams(booking.id))
    expect(approveResponse.status).toBe(200)
    expect((await approveResponse.json()).booking.status).toBe('APPROVED')

    actAs(client)
    const paymentForm = new FormData()
    paymentForm.set('bookingId', booking.id)
    paymentForm.set('amount', '4000')
    paymentForm.set('method', 'CASH_ON_VISIT')
    paymentForm.set('referenceNumber', 'CASH-001')
    const paymentResponse = await submitPayment(formRequest('/api/payments', paymentForm))
    expect(paymentResponse.status).toBe(201)
    const { payment } = await paymentResponse.json()

    const overpayForm = new FormData()
    overpayForm.set('bookingId', booking.id)
    overpayForm.set('amount', '7000')
    overpayForm.set('method', 'CASH_ON_VISIT')
    overpayForm.set('referenceNumber', 'CASH-002')
    expect((await submitPayment(formRequest('/api/payments', overpayForm))).status).toBe(400)

    actAs(owner)
    const confirmPaymentResponse = await confirmPayment(request(`/api/payments/${payment.id}/confirm`, 'POST', {}), routeParams(payment.id))
    expect(confirmPaymentResponse.status).toBe(200)
    const confirmation = await confirmPaymentResponse.json()
    expect(confirmation.remainingBalance).toBe(6000)

    const afterQuote = await prisma.booking.findUnique({ where: { id: booking.id } })
    expect(afterQuote?.amountPaid).toBe(4000)
    expect(afterQuote?.remainingBalance).toBe(6000)

    const completedResponse = await completeBooking(request(`/api/bookings/${booking.id}/complete`, 'POST', {}), routeParams(booking.id))
    expect(completedResponse.status).toBe(200)
    expect((await completedResponse.json()).booking.status).toBe('COMPLETED')

    actAs(client)
    const ratingResponse = await submitRating(request('/api/ratings', 'POST', { bookingId: booking.id, score: 5, comment: 'Wonderful' }))
    expect(ratingResponse.status).toBe(201)
    expect((await submitRating(request('/api/ratings', 'POST', { bookingId: booking.id, score: 4 }))).status).toBe(409)

    const receiptsResponse = await listReceipts()
    expect(receiptsResponse.status).toBe(200)
    const { receipts } = await receiptsResponse.json()
    expect(receipts).toHaveLength(1)
    expect(receipts[0].amount).toBe(4000)

    actAs(owner)
    const ratingId = (await ratingResponse.json()).rating.id as string
    const replyResponse = await replyToRating(
      request(`/api/ratings/${ratingId}`, 'PATCH', { adminReply: 'Thank you!' }),
      routeParams(ratingId),
    )
    expect(replyResponse.status).toBe(200)
    const repliedRating = (await replyResponse.json()).rating
    // RatingsManager swaps this object straight into the list it renders, so the
    // reply payload must carry the same relations as GET /api/ratings.
    expect(repliedRating.client.firstName).toBeTruthy()
    expect(repliedRating.booking.id).toBe(booking.id)
  })
})

describe('custom plan workflow', () => {
  let owner: Awaited<ReturnType<typeof createUser>>
  let client: Awaited<ReturnType<typeof createUser>>

  beforeEach(async () => {
    await resetDatabase()
    owner = await createUser('MASTER_ADMIN')
    client = await createUser('CLIENT')
  })

  it('accepts a custom request without a package and supports rejection', async () => {
    actAs(client)
    const response = await submitBooking(request('/api/bookings', 'POST', {
      type: 'CUSTOM',
      eventType: 'Corporate gala',
      occasionCategory: 'Corporate',
      eventDate: futureDate(30),
      venue: 'Test Venue',
      venueType: 'Other',
      expectedGuestCount: 120,
      budgetRange: 'PHP 50k-80k',
      decorWishes: 'Teal and sage styling',
      agreementAccepted: true,
      selectedAddOns: [],
    }))
    expect(response.status).toBe(201)
    const { booking } = await response.json()
    expect(booking.type).toBe('CUSTOM')
    expect(booking.packageId).toBeNull()
    expect(booking.totalPrice).toBeNull()

    actAs(owner)
    const rejectResponse = await rejectBooking(request(`/api/bookings/${booking.id}/reject`, 'POST', { reason: 'Date not serviceable' }), routeParams(booking.id))
    expect(rejectResponse.status).toBe(200)
    expect((await rejectResponse.json()).booking.status).toBe('REJECTED')
  })

  it('stores custom reference photos privately', async () => {
    actAs(client)
    const form = new FormData()
    form.set('type', 'CUSTOM')
    form.set('eventType', 'Debut')
    form.set('occasionCategory', 'Debut')
    form.set('eventDate', futureDate(35))
    form.set('venue', 'Test Venue')
    form.set('venueType', 'Other')
    form.set('expectedGuestCount', '100')
    form.set('budgetRange', 'To be discussed')
    form.set('decorWishes', 'Soft floral details')
    form.set('agreementAccepted', 'true')
    form.set('selectedAddOns', '[]')
    form.append('referencePhotos', new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], 'vision.png', { type: 'image/png' }))

    const response = await submitBooking(formRequest('/api/bookings', form))
    expect(response.status).toBe(201)
    const { booking } = await response.json()
    const urls = JSON.parse(booking.referencePhotos) as string[]
    expect(urls).toHaveLength(1)
    expect(urls[0]).toMatch(/^\/api\/files\/reference\/reference-[a-zA-Z0-9.-]+\.png$/)
    const filename = urls[0].split('/').pop() as string
    expect((await readFile(privateUploadPath('reference', filename))).byteLength).toBe(8)
  })

  it('requires the agreement and valid package data', async () => {
    actAs(client)
    const noAgreement = await submitBooking(request('/api/bookings', 'POST', {
      type: 'CUSTOM',
      eventType: 'Debut',
      occasionCategory: 'Debut',
      eventDate: futureDate(),
      venue: 'Test Venue',
      venueType: 'Other',
      expectedGuestCount: 40,
      selectedAddOns: [],
    }))
    expect(noAgreement.status).toBe(400)
  })
})

describe('date conflicts and cancellation', () => {
  let owner: Awaited<ReturnType<typeof createUser>>
  let clientA: Awaited<ReturnType<typeof createUser>>
  let clientB: Awaited<ReturnType<typeof createUser>>
  let clientC: Awaited<ReturnType<typeof createUser>>

  beforeEach(async () => {
    await resetDatabase()
    owner = await createUser('MASTER_ADMIN')
    clientA = await createUser('CLIENT')
    clientB = await createUser('CLIENT')
    clientC = await createUser('CLIENT')
  })

  it('marks competing pending requests unavailable when one is approved', async () => {
    const sharedDate = futureDate(50)
    const first = await createBooking(clientA.id, { eventDate: sharedDate, status: 'PENDING' })
    const second = await createBooking(clientB.id, { eventDate: sharedDate, status: 'PENDING' })

    actAs(owner)
    const approveResponse = await approveBooking(request(`/api/bookings/${first.id}/approve`, 'POST', {}), routeParams(first.id))
    expect(approveResponse.status).toBe(200)

    expect((await prisma.booking.findUniqueOrThrow({ where: { id: second.id } })).status).toBe('DATE_UNAVAILABLE')

    actAs(clientC)
    const lateResponse = await submitBooking(request('/api/bookings', 'POST', {
      type: 'CUSTOM',
      eventType: 'Wedding',
      occasionCategory: 'Wedding',
      eventDate: sharedDate,
      venue: 'Test Venue',
      venueType: 'Other',
      expectedGuestCount: 60,
      agreementAccepted: true,
      selectedAddOns: [],
    }))
    expect(lateResponse.status).toBe(409)
  })

  it('cancels pending requests free and approved events with compensation', async () => {
    const pending = await createBooking(clientA.id, { status: 'PENDING' })
    const approved = await createBooking(clientA.id, { status: 'APPROVED', totalPrice: 15000 })

    actAs(clientB)
    expect((await cancelBooking(request(`/api/bookings/${pending.id}/cancel`, 'POST', {}), routeParams(pending.id))).status).toBe(403)

    actAs(clientA)
    const freeCancel = await cancelBooking(request(`/api/bookings/${pending.id}/cancel`, 'POST', {}), routeParams(pending.id))
    expect(freeCancel.status).toBe(200)
    const freeResult = await freeCancel.json()
    expect(freeResult.booking.status).toBe('CANCELLED')
    expect(freeResult.fee).toBe(0)

    const feeCancel = await cancelBooking(request(`/api/bookings/${approved.id}/cancel`, 'POST', {}), routeParams(approved.id))
    expect(feeCancel.status).toBe(200)
    const feeResult = await feeCancel.json()
    expect(feeResult.booking.status).toBe('CANCELLED_WITH_FEE')
    expect(feeResult.fee).toBe(2000)
    expect(feeResult.booking.cancellationFee).toBe(2000)

    expect((await cancelBooking(request(`/api/bookings/${approved.id}/cancel`, 'POST', {}), routeParams(approved.id))).status).toBe(400)
  })
})

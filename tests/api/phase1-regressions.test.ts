import bcrypt from 'bcryptjs'
import { beforeEach, describe, expect, it } from 'vitest'
import { POST as approveBooking } from '@/app/api/bookings/[id]/approve/route'
import { POST as cancelBooking } from '@/app/api/bookings/[id]/cancel/route'
import { GET as listBookings, POST as submitBooking } from '@/app/api/bookings/route'
import { PATCH as updateBooking } from '@/app/api/bookings/[id]/route'
import { GET as availability } from '@/app/api/availability/route'
import { POST as changePassword } from '@/app/api/auth/change-password/route'
import { POST as login } from '@/app/api/auth/login/route'
import { POST as register } from '@/app/api/auth/register/route'
import { GET as listPayments, POST as submitPayment } from '@/app/api/payments/route'
import { POST as confirmPayment } from '@/app/api/payments/[id]/confirm/route'
import { POST as rejectPayment } from '@/app/api/payments/[id]/reject/route'
import { POST as rejectBooking } from '@/app/api/bookings/[id]/reject/route'
import { POST as waiveCancellation } from '@/app/api/bookings/[id]/waive-cancellation/route'
import { clearAllRateLimits } from '@/lib/rateLimit'
import { getSession, signToken, verifyToken } from '@/lib/session'
import { actAs, anonymous, createBooking, createUser, formRequest, futureDate, prisma, request, resetDatabase, routeParams } from '../api-helpers'

const loginBody = { email: 'client@test.invalid', password: 'correct-password-1' }

async function loginClient(isActive = true) {
  const client = await createUser('CLIENT', { email: loginBody.email, isActive })
  await prisma.user.update({
    where: { id: client.id },
    data: { passwordHash: await bcrypt.hash(loginBody.password, 4) },
  })
  return client
}

beforeEach(async () => {
  await resetDatabase()
  clearAllRateLimits()
  anonymous()
})

describe('cancellation agreement regression', () => {
  it('charges the amount captured when the client agreed, not a later Settings value', async () => {
    const client = await createUser('CLIENT')
    const booking = await createBooking(client.id, { status: 'APPROVED', totalPrice: 15000 })
    await prisma.cancellationAgreement.create({
      data: { bookingId: booking.id, clientId: client.id, version: 'original-agreement', amount: 1750 },
    })

    actAs(client)
    const response = await cancelBooking(request(`/api/bookings/${booking.id}/cancel`, 'POST', {}), routeParams(booking.id))
    expect(response.status).toBe(200)
    expect((await response.json()).fee).toBe(1750)
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).cancellationFee).toBe(1750)
  })
})

describe('approval and payment concurrency regressions', () => {
  it('enforces one approved booking per event date at the database boundary', async () => {
    const firstClient = await createUser('CLIENT')
    const secondClient = await createUser('CLIENT')
    const eventDate = futureDate(70)
    await createBooking(firstClient.id, { eventDate, status: 'APPROVED' })
    await expect(createBooking(secondClient.id, { eventDate, status: 'APPROVED' })).rejects.toMatchObject({ code: 'P2002' })
  })

  it('allows only one approval to win when two requests race for a date', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const firstClient = await createUser('CLIENT')
    const secondClient = await createUser('CLIENT')
    const eventDate = futureDate(71)
    const first = await createBooking(firstClient.id, { eventDate })
    const second = await createBooking(secondClient.id, { eventDate })

    actAs(owner)
    const responses = await Promise.all([
      approveBooking(request(`/api/bookings/${first.id}/approve`, 'POST', {}), routeParams(first.id)),
      approveBooking(request(`/api/bookings/${second.id}/approve`, 'POST', {}), routeParams(second.id)),
    ])
    expect(responses.map((response) => response.status)).toContain(200)
    expect(responses.every((response) => [200, 400, 409].includes(response.status))).toBe(true)
    expect(await prisma.booking.count({ where: { eventDate, status: 'APPROVED' } })).toBe(1)
  })

  it('creates exactly one receipt when the same payment is confirmed twice concurrently', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const client = await createUser('CLIENT')
    const booking = await createBooking(client.id, { status: 'APPROVED', totalPrice: 10000 })
    const payment = await prisma.payment.create({
      data: { bookingId: booking.id, amount: 4000, method: 'CASH_ON_VISIT', referenceNumber: 'RACE-CONFIRM' },
    })

    actAs(owner)
    const responses = await Promise.all([
      confirmPayment(request(`/api/payments/${payment.id}/confirm`, 'POST', {}), routeParams(payment.id)),
      confirmPayment(request(`/api/payments/${payment.id}/confirm`, 'POST', {}), routeParams(payment.id)),
    ])
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409])
    expect(await prisma.receipt.count({ where: { paymentId: payment.id } })).toBe(1)
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).amountPaid).toBe(4000)
  })

  it('does not let concurrent confirmations exceed the agreed total', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const client = await createUser('CLIENT')
    const booking = await createBooking(client.id, { status: 'APPROVED', totalPrice: 10000 })
    const payments = await Promise.all([1, 2].map((sequence) => prisma.payment.create({
      data: { bookingId: booking.id, amount: 6000, method: 'CASH_ON_VISIT', referenceNumber: `RACE-OVERPAY-${sequence}` },
    })))

    actAs(owner)
    const responses = await Promise.all(payments.map((payment) =>
      confirmPayment(request(`/api/payments/${payment.id}/confirm`, 'POST', {}), routeParams(payment.id)),
    ))
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409])
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).amountPaid).toBe(6000)
    expect(await prisma.receipt.count({ where: { bookingId: booking.id } })).toBe(1)
  })

  it('does not let concurrent payment submissions reserve more than the balance', async () => {
    const client = await createUser('CLIENT')
    const booking = await createBooking(client.id, { status: 'APPROVED', totalPrice: 10000 })
    actAs(client)

    const responses = await Promise.all([1, 2].map((sequence) => {
      const form = new FormData()
      form.set('bookingId', booking.id)
      form.set('amount', '6000')
      form.set('method', 'CASH_ON_VISIT')
      form.set('referenceNumber', `RACE-SUBMIT-${sequence}`)
      return submitPayment(formRequest('/api/payments', form))
    }))

    expect(responses.map((response) => response.status).sort()).toEqual([201, 400])
    expect(await prisma.payment.count({ where: { bookingId: booking.id } })).toBe(1)
    expect((await prisma.payment.findFirstOrThrow({ where: { bookingId: booking.id } })).amount).toBe(6000)
  })
})

describe('booking money update regressions', () => {
  it('keeps the remaining balance exact to centavos after an agreed-total update', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const client = await createUser('CLIENT')
    const booking = await createBooking(client.id, {
      status: 'APPROVED',
      totalPrice: 20,
      amountPaid: 10.03,
      remainingBalance: 9.97,
    })

    actAs(owner)
    const response = await updateBooking(
      request(`/api/bookings/${booking.id}`, 'PATCH', { totalPrice: 10.1 }),
      routeParams(booking.id),
    )

    expect(response.status).toBe(200)
    const updated = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })
    expect(updated.totalPrice).toBe(10.1)
    expect(updated.remainingBalance).toBe(0.07)
  })

  it('accepts a custom down payment equal to the total at centavo precision', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const client = await createUser('CLIENT')
    const booking = await createBooking(client.id, {
      status: 'APPROVED',
      totalPrice: 0.3,
      amountPaid: 0,
      remainingBalance: 0.3,
    })

    actAs(owner)
    const response = await updateBooking(
      request(`/api/bookings/${booking.id}`, 'PATCH', { downPaymentAmount: 0.30000000000000004 }),
      routeParams(booking.id),
    )

    expect(response.status).toBe(200)
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).downPaymentAmount).toBe(0.3)
  })
})

describe('guarded state transition regressions', () => {
  it('rejects a pending payment only once when requests race', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const client = await createUser('CLIENT')
    const booking = await createBooking(client.id, { status: 'APPROVED', totalPrice: 10000 })
    const payment = await prisma.payment.create({
      data: { bookingId: booking.id, amount: 1000, method: 'CASH_ON_VISIT', referenceNumber: 'RACE-REJECT' },
    })
    actAs(owner)
    const responses = await Promise.all([1, 2].map(() => rejectPayment(
      request(`/api/payments/${payment.id}/reject`, 'POST', { reason: 'Proof is unclear' }),
      routeParams(payment.id),
    )))
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409])
    expect((await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })).status).toBe('REJECTED')
  })

  it('rejects a pending booking only once when requests race', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const client = await createUser('CLIENT')
    const booking = await createBooking(client.id)
    actAs(owner)
    const responses = await Promise.all([1, 2].map(() => rejectBooking(
      request(`/api/bookings/${booking.id}/reject`, 'POST', { reason: 'Date cannot be accommodated' }),
      routeParams(booking.id),
    )))
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409])
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).status).toBe('REJECTED')
  })

  it('waives a cancellation fee only once when requests race', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const client = await createUser('CLIENT')
    const booking = await createBooking(client.id, { status: 'CANCELLED_WITH_FEE', cancellationFee: 2000 })
    actAs(owner)
    const responses = await Promise.all([1, 2].map(() => waiveCancellation(
      request(`/api/bookings/${booking.id}/waive-cancellation`, 'POST', { reason: 'Goodwill waiver' }),
      routeParams(booking.id),
    )))
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409])
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).cancellationWaived).toBe(true)
  })
})

describe('input and public-data regressions', () => {
  it('rejects invalid booking and payment filter values', async () => {
    const owner = await createUser('MASTER_ADMIN')
    actAs(owner)
    expect((await listBookings(request('/api/bookings?status=NOT_A_STATUS'))).status).toBe(400)
    expect((await listBookings(request('/api/bookings?type=NOT_A_TYPE'))).status).toBe(400)
    expect((await listPayments(request('/api/payments?status=NOT_A_STATUS'))).status).toBe(400)
  })

  it('does not expose private business settings through public availability', async () => {
    const response = await availability(request('/api/availability'))
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data).not.toHaveProperty('settings')
    expect(JSON.stringify(data)).not.toContain('cancellationFee')
    expect(JSON.stringify(data)).not.toContain('downPaymentPercentage')
  })

  it.each([
    ['an invalid calendar date', { eventDate: '2030-02-30' }],
    ['a date with trailing input', { eventDate: '2030-03-01junk' }],
    ['a negative budget', { budget: -1 }],
    ['a non-finite budget', { budget: 'not-a-number' }],
    ['an excessive guest count', { expectedGuestCount: 100001 }],
  ])('rejects %s instead of coercing it', async (_label, override) => {
    const client = await createUser('CLIENT')
    actAs(client)
    const response = await submitBooking(request('/api/bookings', 'POST', {
      type: 'CUSTOM',
      eventType: 'Birthday',
      occasionCategory: 'Birthday',
      eventDate: futureDate(),
      venue: 'Test Venue',
      venueType: 'Other',
      expectedGuestCount: 50,
      agreementAccepted: true,
      selectedAddOns: [],
      ...override,
    }))
    expect(response.status).toBe(400)
  })

  it('caps active pending requests and blocks a duplicate client/date request', async () => {
    const client = await createUser('CLIENT')
    const eventDate = futureDate(75)
    const payload = {
      type: 'CUSTOM', eventType: 'Birthday', occasionCategory: 'Birthday', eventDate, venue: 'Test Venue', venueType: 'Other',
      expectedGuestCount: 50, agreementAccepted: true, selectedAddOns: [],
    }
    actAs(client)
    expect((await submitBooking(request('/api/bookings', 'POST', payload))).status).toBe(201)
    expect((await submitBooking(request('/api/bookings', 'POST', payload))).status).toBe(409)

    await createBooking(client.id, { eventDate: futureDate(76) })
    await createBooking(client.id, { eventDate: futureDate(77) })
    expect((await submitBooking(request('/api/bookings', 'POST', { ...payload, eventDate: futureDate(78) }))).status).toBe(429)
  })
})

describe('authentication regressions', () => {
  it('returns the same response for unknown, wrong-password, and deactivated accounts', async () => {
    await loginClient(false)
    const responses = await Promise.all([
      login(request('/api/auth/login', 'POST', { email: 'unknown@test.invalid', password: 'wrong' })),
      login(request('/api/auth/login', 'POST', { ...loginBody, password: 'wrong' })),
      login(request('/api/auth/login', 'POST', loginBody)),
    ])
    expect(responses.map((response) => response.status)).toEqual([401, 401, 401])
    const bodies = await Promise.all(responses.map((response) => response.json()))
    expect(new Set(bodies.map((body) => JSON.stringify(body))).size).toBe(1)
  })

  it('normalizes equivalent Philippine phone numbers before duplicate checks', async () => {
    const first = await register(request('/api/auth/register', 'POST', {
      email: 'first@test.invalid', phone: '+63 977 186 2707', password: 'password123', firstName: ' First ', lastName: ' Client ',
    }))
    expect(first.status).toBe(200)
    // P2: storage is now international E.164; equivalent PH inputs share one value.
    expect((await prisma.user.findUniqueOrThrow({ where: { email: 'first@test.invalid' } })).phone).toBe('+639771862707')

    const duplicate = await register(request('/api/auth/register', 'POST', {
      email: 'second@test.invalid', phone: '0977-186-2707', password: 'password123', firstName: 'Second', lastName: 'Client',
    }))
    expect(duplicate.status).toBe(409)
  })

  it('rejects expired session tokens even when their signature is valid', async () => {
    const client = await createUser('CLIENT')
    const expired = signToken({
      id: client.id, email: client.email, role: client.role, firstName: client.firstName,
      lastName: client.lastName, isActive: true, exp: Math.floor(Date.now() / 1000) - 1,
    })
    expect(verifyToken(expired)).toBeNull()
  })

  it('invalidates older tokens after a password change and enforces password strength', async () => {
    const client = await loginClient()
    actAs(client)
    const weak = await changePassword(request('/api/auth/change-password', 'POST', {
      currentPassword: loginBody.password, newPassword: 'onlyletters',
    }))
    expect(weak.status).toBe(400)

    const changed = await changePassword(request('/api/auth/change-password', 'POST', {
      currentPassword: loginBody.password, newPassword: 'new-password-2',
    }))
    expect(changed.status).toBe(200)
    const updated = await prisma.user.findUniqueOrThrow({ where: { id: client.id } })
    expect(updated.tokenVersion).toBe(1)

    // actAs signs with the old default version, equivalent to a pre-change cookie.
    actAs(updated)
    expect(await getSession()).toBeNull()
  })
})

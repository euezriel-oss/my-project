import { beforeEach, describe, expect, it } from 'vitest'
import { POST as submitBooking, GET as listBookings } from '@/app/api/bookings/route'
import { GET as listVenues } from '@/app/api/venues/route'
import { actAs, anonymous, createPackage, createUser, futureDate, prisma, request, resetDatabase } from '../api-helpers'

function customPayload(overrides: Record<string, unknown> = {}) {
  return {
    type: 'CUSTOM',
    eventType: 'Church wedding',
    occasionCategory: 'Wedding',
    eventDate: futureDate(60),
    venue: 'Our Family Garden',
    venueType: 'Garden or outdoor',
    expectedGuestCount: 50,
    agreementAccepted: true,
    ...overrides,
  }
}

describe('C2 booking venue and occasion rules', () => {
  let client: Awaited<ReturnType<typeof createUser>>

  beforeEach(async () => {
    await resetDatabase()
    client = await createUser('CLIENT')
    actAs(client)
  })

  it('rejects a missing or unknown venue type with 400', async () => {
    const noType = customPayload()
    delete (noType as Record<string, unknown>).venueType
    expect((await submitBooking(request('/api/bookings', 'POST', noType))).status).toBe(400)
    expect((await submitBooking(request('/api/bookings', 'POST', customPayload({ venueType: 'Castle' })))).status).toBe(400)
  })

  it('rejects a missing or unknown occasion category with 400 for custom plans', async () => {
    const noCategory = customPayload()
    delete (noCategory as Record<string, unknown>).occasionCategory
    expect((await submitBooking(request('/api/bookings', 'POST', noCategory))).status).toBe(400)
    expect((await submitBooking(request('/api/bookings', 'POST', customPayload({ occasionCategory: 'Rave' })))).status).toBe(400)
  })

  it('stores a listed venue canonically with venueId, ignoring case and extra spaces', async () => {
    const venue = await prisma.venue.create({ data: { name: 'San Sebastian Cathedral', type: 'Church' } })
    const response = await submitBooking(request('/api/bookings', 'POST', customPayload({
      venueType: 'Church',
      venue: '  san   sebastian CATHEDRAL ',
    })))
    expect(response.status).toBe(201)
    const { booking } = await response.json()
    expect(booking.venue).toBe('San Sebastian Cathedral')
    expect(booking.venueId).toBe(venue.id)
    expect(booking.venueIsCustom).toBe(false)
    expect(booking.venueType).toBe('Church')
  })

  it('does not match a listed venue of a different type', async () => {
    await prisma.venue.create({ data: { name: 'San Sebastian Cathedral', type: 'Church' } })
    const response = await submitBooking(request('/api/bookings', 'POST', customPayload({
      venueType: 'Hotel',
      venue: 'San Sebastian Cathedral',
    })))
    expect(response.status).toBe(201)
    const { booking } = await response.json()
    expect(booking.venueId).toBeNull()
    expect(booking.venueIsCustom).toBe(true)
  })

  it('stores a safe custom venue trimmed with collapsed spaces and venueIsCustom', async () => {
    const response = await submitBooking(request('/api/bookings', 'POST', customPayload({
      venue: '  Our   Family   Garden  ',
    })))
    expect(response.status).toBe(201)
    const { booking } = await response.json()
    expect(booking.venue).toBe('Our Family Garden')
    expect(booking.venueIsCustom).toBe(true)
    expect(booking.venueId).toBeNull()
  })

  it('rejects unsafe custom venues with 400', async () => {
    for (const venue of ['ab', 'aaaaa Hall', '<b>Hall</b>', 'http://evil.example', 'www.evil.example', 'Hall @ Home', '12 ab']) {
      const response = await submitBooking(request('/api/bookings', 'POST', customPayload({ venue })))
      expect(response.status, venue).toBe(400)
    }
  })

  it('stores a listed occasion canonically and flags custom occasions', async () => {
    const listed = await submitBooking(request('/api/bookings', 'POST', customPayload({ eventType: '  church   WEDDING ' })))
    expect(listed.status).toBe(201)
    const listedBooking = (await listed.json()).booking
    expect(listedBooking.eventType).toBe('Church wedding')
    expect(listedBooking.eventTypeIsCustom).toBe(false)
    expect(listedBooking.occasionCategory).toBe('Wedding')

    await prisma.booking.deleteMany()
    const custom = await submitBooking(request('/api/bookings', 'POST', customPayload({
      occasionCategory: 'Other',
      eventType: 'Golden  anniversary  thanksgiving',
    })))
    expect(custom.status).toBe(201)
    const customBooking = (await custom.json()).booking
    expect(customBooking.eventType).toBe('Golden anniversary thanksgiving')
    expect(customBooking.eventTypeIsCustom).toBe(true)
  })

  it('rejects unsafe custom occasions with 400', async () => {
    for (const eventType of ['ab', 'aaaaa party', 'Party <script>', 'www.party.example']) {
      const response = await submitBooking(request('/api/bookings', 'POST', customPayload({ occasionCategory: 'Other', eventType })))
      expect(response.status, eventType).toBe(400)
    }
  })

  it('requires a valid venue type but no occasion category for package bookings', async () => {
    const pkg = await createPackage(null)
    const base = {
      type: 'PACKAGE', packageId: pkg.id, eventType: 'Wedding',
      eventDate: futureDate(45), venue: 'Test Hall',
      expectedGuestCount: 80, agreementAccepted: true,
    }
    expect((await submitBooking(request('/api/bookings', 'POST', base))).status).toBe(400)
    const ok = await submitBooking(request('/api/bookings', 'POST', { ...base, venueType: 'Other' }))
    expect(ok.status).toBe(201)
    const { booking } = await ok.json()
    expect(booking.venueIsCustom).toBe(true)
    expect(booking.eventTypeIsCustom).toBe(false)
  })

  it('shows sub-admins only the venue name, never the custom markers', async () => {
    await submitBooking(request('/api/bookings', 'POST', customPayload({ venue: 'Our Family Garden' })))
    await prisma.booking.updateMany({ data: { status: 'APPROVED' } })
    const subAdmin = await createUser('SUB_ADMIN')
    actAs(subAdmin)
    const response = await listBookings(request('/api/bookings', 'GET'))
    expect(response.status).toBe(200)
    const { bookings } = await response.json()
    expect(bookings).toHaveLength(1)
    expect(bookings[0].venue).toBe('Our Family Garden')
    expect(bookings[0]).not.toHaveProperty('venueIsCustom')
    expect(bookings[0]).not.toHaveProperty('venueId')
    expect(bookings[0]).not.toHaveProperty('venueType')
  })
})

describe('C2 venue list endpoint', () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  it('returns active venues of the requested type for signed-in users', async () => {
    const client = await createUser('CLIENT')
    await prisma.venue.create({ data: { name: 'San Sebastian Cathedral', type: 'Church', address: 'Rizal St' } })
    await prisma.venue.create({ data: { name: 'Hidden Chapel', type: 'Church', isActive: false } })
    await prisma.venue.create({ data: { name: 'L’Fisher Hotel', type: 'Hotel' } })
    actAs(client)
    const response = await listVenues(request('/api/venues?type=Church', 'GET'))
    expect(response.status).toBe(200)
    const { venues } = await response.json()
    expect(venues).toHaveLength(1)
    expect(venues[0]).toMatchObject({ name: 'San Sebastian Cathedral', type: 'Church', address: 'Rizal St' })
    expect(venues[0].id).toBeTruthy()
  })

  it('rejects an unknown venue type and anonymous callers', async () => {
    const client = await createUser('CLIENT')
    actAs(client)
    expect((await listVenues(request('/api/venues?type=Castle', 'GET'))).status).toBe(400)
    anonymous()
    expect((await listVenues(request('/api/venues?type=Church', 'GET'))).status).toBe(401)
  })
})

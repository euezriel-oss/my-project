import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  actAs,
  anonymous,
  createBooking,
  createUser,
  prisma,
  resetDatabase,
  routeParams,
} from '../api-helpers'
import { GET as listVenues, POST as createVenue } from '@/app/api/venues/route'
import { PATCH as updateVenue } from '@/app/api/venues/[id]/route'

function jsonRequest(url: string, method: string, body: unknown) {
  return new Request(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }) as never
}

describe('A3 owner venue management', () => {
  beforeEach(async () => { await resetDatabase() })
  afterEach(async () => { await anonymous() })

  it('owner lists every venue of every type, inactive ones included, grouped client-side from a flat list', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)
    await prisma.venue.create({ data: { name: 'San Agustin Church', type: 'Church' } })
    await prisma.venue.create({ data: { name: 'Old Hall', type: 'Function hall or events place', isActive: false } })

    const response = await listVenues(new Request('http://test/api/venues') as never)
    expect(response.status).toBe(200)
    const { venues } = await response.json()
    const names = venues.map((v: { name: string }) => v.name)
    expect(names).toContain('San Agustin Church')
    expect(names).toContain('Old Hall')
    expect(venues.find((v: { name: string }) => v.name === 'Old Hall').isActive).toBe(false)
  })

  it('the typed combobox endpoint keeps excluding inactive venues', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)
    await prisma.venue.create({ data: { name: 'Old Hall', type: 'Church', isActive: false } })

    const typed = await listVenues(new Request('http://test/api/venues?type=Church') as never)
    expect((await typed.json()).venues).toHaveLength(0)
  })

  it('only the owner can list all venues', async () => {
    const client = await createUser('CLIENT')
    await actAs(client)
    expect((await listVenues(new Request('http://test/api/venues') as never)).status).toBe(403)

    const sub = await createUser('SUB_ADMIN')
    await actAs(sub)
    expect((await listVenues(new Request('http://test/api/venues') as never)).status).toBe(403)

    await anonymous()
    expect((await listVenues(new Request('http://test/api/venues') as never)).status).toBe(401)
  })

  it('owner adds a venue directly without a booking', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)

    const response = await createVenue(jsonRequest('http://test/api/venues', 'POST', {
      name: 'Grand Ballroom', type: 'Hotel', address: '123 Main St',
    }))
    expect(response.status).toBe(201)
    const { venue } = await response.json()
    expect(venue.name).toBe('Grand Ballroom')
    expect(venue.address).toBe('123 Main St')
    expect(venue.isActive).toBe(true)
  })

  it('re-adding an existing name in the same type returns the venue without duplicating it', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)
    const first = await createVenue(jsonRequest('http://test/api/venues', 'POST', { name: 'Paradise Garden', type: 'Garden or outdoor' }))
    const second = await createVenue(jsonRequest('http://test/api/venues', 'POST', { name: 'paradise  garden', type: 'Garden or outdoor' }))
    expect(second.status).toBe(200)
    expect(await prisma.venue.count()).toBe(1)
    expect(((await second.json()) as { venue: { id: string } }).venue.id).toBe(((await first.json()) as { venue: { id: string } }).venue.id)
  })

  it('owner edits name, type and address', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)
    const { id } = await prisma.venue.create({ data: { name: 'Old Hall', type: 'Hotel' } })

    const response = await updateVenue(jsonRequest(`http://test/api/venues/${id}`, 'PATCH', {
      name: 'Renovated Hall', type: 'Function hall or events place', address: '456 Bay Ave',
    }), routeParams(id))
    expect(response.status).toBe(200)
    const updated = await prisma.venue.findUnique({ where: { id } })
    expect(updated?.name).toBe('Renovated Hall')
    expect(updated?.type).toBe('Function hall or events place')
    expect(updated?.address).toBe('456 Bay Ave')
  })

  it('editing rejects a duplicate name in the same type and invalid types', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)
    const a = await prisma.venue.create({ data: { name: 'Taken Hall', type: 'Hotel' } })
    const b = await prisma.venue.create({ data: { name: 'Free Hall', type: 'Hotel' } })

    const dupe = await updateVenue(jsonRequest(`http://test/api/venues/${b.id}`, 'PATCH', { name: 'taken hall' }), routeParams(b.id))
    expect(dupe.status).toBe(400)

    const badType = await updateVenue(jsonRequest(`http://test/api/venues/${b.id}`, 'PATCH', { type: 'Volcano' }), routeParams(b.id))
    expect(badType.status).toBe(400)
    expect(await prisma.venue.findUnique({ where: { id: a.id } })).toMatchObject({ name: 'Taken Hall' })
  })

  it('deactivating removes a venue from the booking combobox while historical bookings keep its name', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)
    const venue = await prisma.venue.create({ data: { name: 'San Agustin Church', type: 'Church' } })
    const client = await createUser('CLIENT')
    const booking = await createBooking(client.id, {
      venue: 'San Agustin Church', venueType: 'Church', venueIsCustom: false, venueId: venue.id,
    })

    const response = await updateVenue(jsonRequest(`http://test/api/venues/${venue.id}`, 'PATCH', { isActive: false }), routeParams(venue.id))
    expect(response.status).toBe(200)

    const publicList = await listVenues(new Request('http://test/api/venues?type=Church') as never)
    expect((await publicList.json()).venues).toHaveLength(0)

    expect((await prisma.booking.findUnique({ where: { id: booking.id } }))?.venue).toBe('San Agustin Church')
  })

  it('clients and sub-admins cannot add or edit venues', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)
    const venue = await prisma.venue.create({ data: { name: 'Grand Ballroom', type: 'Hotel' } })

    for (const role of ['CLIENT', 'SUB_ADMIN'] as const) {
      const user = await createUser(role)
      await actAs(user)

      expect((await createVenue(jsonRequest('http://test/api/venues', 'POST', { name: 'Nope Venue', type: 'Hotel' }))).status).toBe(403)
      expect((await updateVenue(jsonRequest(`http://test/api/venues/${venue.id}`, 'PATCH', { name: 'Nope Venue' }), routeParams(venue.id))).status).toBe(403)
    }

    expect(await prisma.venue.count()).toBe(1)
  })

  it('isActive must be a real boolean, not the string "false"', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)
    const venue = await prisma.venue.create({ data: { name: 'Grand Ballroom', type: 'Hotel' } })

    const response = await updateVenue(jsonRequest(`http://test/api/venues/${venue.id}`, 'PATCH', { isActive: 'false' }), routeParams(venue.id))
    expect(response.status).toBe(400)
    expect((await prisma.venue.findUnique({ where: { id: venue.id } }))?.isActive).toBe(true)
  })

  it('unknown venue id returns 404', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)
    expect((await updateVenue(jsonRequest('http://test/api/venues/nope', 'PATCH', { name: 'No Hall' }), routeParams('nope'))).status).toBe(404)
  })
})

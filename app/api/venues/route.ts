import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requireMasterAdmin } from '@/lib/session'
import { jsonError, serverError } from '@/lib/api'
import { VENUE_TYPES, findListedOption, validateCustomText } from '@/lib/event-options'

export async function GET(request: NextRequest) {
  try {
    const user = await getSession()
    if (!user) return jsonError('Unauthorized', 401)

    const type = new URL(request.url).searchParams.get('type')

    // Without a type filter this is the owner's management listing: every
    // venue, inactive included. Only the owner may see deactivated venues.
    if (!type) {
      if (user.role !== 'MASTER_ADMIN') return jsonError('Forbidden', 403)
      const venues = await prisma.venue.findMany({
        orderBy: [{ type: 'asc' }, { name: 'asc' }],
      })
      return NextResponse.json({ venues })
    }

    if (!(VENUE_TYPES as readonly string[]).includes(type)) {
      return jsonError('Unknown venue type', 400)
    }

    const venues = await prisma.venue.findMany({
      where: { type, isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, type: true, address: true },
    })
    return NextResponse.json({ venues })
  } catch (error) {
    return serverError(error, 'Failed to fetch venues')
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireMasterAdmin()
    const body = await request.json()
    const type = typeof body.type === 'string' ? body.type : ''
    if (!(VENUE_TYPES as readonly string[]).includes(type)) return jsonError('Unknown venue type', 400)
    const checked = validateCustomText(typeof body.name === 'string' ? body.name : '')
    if (!checked.ok) return jsonError(checked.error, 400)
    const address = typeof body.address === 'string' && body.address.trim() ? body.address.trim() : null

    const bookingId = typeof body.bookingId === 'string' ? body.bookingId : null
    const booking = bookingId ? await prisma.booking.findUnique({ where: { id: bookingId } }) : null
    if (bookingId && !booking) return jsonError('Booking not found', 404)
    if (booking && (!booking.venueIsCustom || booking.venueType !== type || findListedOption(booking.venue, [checked.value]) !== checked.value)) {
      return jsonError('Venue must match the custom venue and type on this booking', 400)
    }

    const candidates = await prisma.venue.findMany({ where: { type } })
    const existing = candidates.find((candidate) => findListedOption(candidate.name, [checked.value]) === checked.value)
    const venue = await prisma.$transaction(async (tx) => {
      const listed = existing
        ? await tx.venue.update({ where: { id: existing.id }, data: { isActive: true, ...(address ? { address } : {}) } })
        : await tx.venue.create({ data: { name: checked.value, type, address, isActive: true } })
      if (booking) {
        await tx.booking.update({
          where: { id: booking.id },
          data: { venue: listed.name, venueId: listed.id, venueIsCustom: false },
        })
      }
      return listed
    })
    return NextResponse.json({ venue }, { status: existing ? 200 : 201 })
  } catch (error) {
    return serverError(error, 'Failed to add venue')
  }
}

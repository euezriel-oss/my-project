import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getSession, requireAuth } from '@/lib/session'
import { jsonError, serverError } from '@/lib/api'
import { getDateBlock } from '@/lib/bookings'
import { getSettings } from '@/lib/settings'
import { removeUploads, saveUpload, type SavedUpload } from '@/lib/uploads'
import { createNotification } from '@/lib/notifications'
import { OCCASION_OPTIONS, VENUE_TYPES, findListedOption, validateCustomText } from '@/lib/event-options'

const BOOKING_STATUSES = [
  'PENDING', 'APPROVED', 'DATE_UNAVAILABLE', 'REJECTED', 'COMPLETED',
  'CANCELLED', 'CANCELLED_WITH_FEE',
] as const

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

const calendarDate = z.string().refine(isCalendarDate, 'Enter a real calendar date in YYYY-MM-DD format')

function optionalText(maxLength: number) {
  return z.preprocess(
    (value) => value === '' || value === undefined ? null : value,
    z.string().trim().max(maxLength).nullable(),
  )
}

const bookingSchema = z.object({
  type: z.enum(['PACKAGE', 'CUSTOM']).default('PACKAGE'),
  packageId: optionalText(100),
  eventType: z.string().trim().min(1, 'Event type is required').max(100),
  eventDate: calendarDate,
  venue: z.string().trim().min(1, 'Venue is required').max(300),
  venueType: z.string().trim().max(100).optional(),
  occasionCategory: z.string().trim().max(100).optional(),
  expectedGuestCount: z.coerce.number().int().min(1).max(100000),
  preferredTheme: optionalText(300),
  budget: z.preprocess(
    (value) => value === '' || value === undefined || value === null ? null : Number(value),
    z.number().finite().min(0).max(1_000_000_000_000).nullable(),
  ),
  budgetRange: optionalText(100),
  notes: optionalText(5000),
  decorWishes: optionalText(5000),
  agreementAccepted: z.union([z.boolean(), z.string()]).refine(
    (value) => value === true || value === 'true',
    'You must accept the cancellation agreement before booking',
  ),
  selectedAddOns: z.preprocess((value) => {
    if (typeof value !== 'string') return value
    try {
      return JSON.parse(value)
    } catch {
      return value
    }
  }, z.array(z.object({
    addOnId: z.string().min(1).max(100),
    quantity: z.coerce.number().int().min(1).max(100).default(1),
  })).max(50).default([])),
}).refine((value) => value.type !== 'PACKAGE' || Boolean(value.packageId), {
  message: 'Choose a package',
  path: ['packageId'],
})

const querySchema = z.object({
  status: z.union([z.enum(BOOKING_STATUSES), z.literal('ALL')]).optional(),
  type: z.enum(['PACKAGE', 'CUSTOM']).optional(),
  date: calendarDate.optional(),
})

class BookingRequestError extends Error {
  constructor(public code: 'DUPLICATE_REQUEST' | 'PENDING_LIMIT') {
    super(code)
  }
}

export async function POST(request: NextRequest) {
  let uploadedFiles: SavedUpload[] = []
  try {
    const user = await requireAuth()
    if (user.role !== 'CLIENT') return jsonError('Only clients can submit booking requests', 403)

    const isMultipart = request.headers.get('content-type')?.includes('multipart/form-data')
    const form = isMultipart ? await request.formData() : null
    let rawBody: unknown
    try {
      rawBody = form ? Object.fromEntries(form.entries()) : await request.json()
    } catch {
      return jsonError('Invalid booking request', 400)
    }
    const parsed = bookingSchema.safeParse(rawBody)
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || 'Invalid booking request', 400)
    const body = parsed.data

    if (body.type === 'PACKAGE') {
      const pkg = await prisma.eventPackage.findFirst({ where: { id: body.packageId!, isActive: true } })
      if (!pkg) return jsonError('The selected package is unavailable', 400)
    }

    // C2: the same venue/occasion rules apply whether or not the request used the UI.
    if (!body.venueType || !(VENUE_TYPES as readonly string[]).includes(body.venueType)) {
      return jsonError('Choose a valid venue type', 400)
    }
    const listedVenues = await prisma.venue.findMany({
      where: { type: body.venueType, isActive: true },
      select: { id: true, name: true },
    })
    const listedVenueName = findListedOption(body.venue, listedVenues.map((venue) => venue.name))
    let venueName: string
    let venueId: string | null = null
    let venueIsCustom = false
    if (listedVenueName) {
      venueName = listedVenueName
      venueId = listedVenues.find((venue) => venue.name === listedVenueName)?.id || null
    } else {
      const customVenue = validateCustomText(body.venue)
      if (!customVenue.ok) return jsonError(customVenue.error, 400)
      venueName = customVenue.value
      venueIsCustom = true
    }

    let occasionCategory: string | null = null
    let eventTypeName = body.eventType
    let eventTypeIsCustom = false
    if (body.type === 'CUSTOM') {
      if (!body.occasionCategory || !Object.prototype.hasOwnProperty.call(OCCASION_OPTIONS, body.occasionCategory)) {
        return jsonError('Choose a valid occasion category', 400)
      }
      occasionCategory = body.occasionCategory
      const listedOccasion = findListedOption(body.eventType, OCCASION_OPTIONS[occasionCategory])
      if (listedOccasion) {
        eventTypeName = listedOccasion
      } else {
        const customOccasion = validateCustomText(body.eventType)
        if (!customOccasion.ok) return jsonError(customOccasion.error, 400)
        eventTypeName = customOccasion.value
        eventTypeIsCustom = true
      }
    }

    const dateBlock = await getDateBlock(body.eventDate)
    if (dateBlock.blocked) return jsonError(dateBlock.reason || 'This date is unavailable', 409)

    const addOnIds = body.selectedAddOns.map((item) => item.addOnId)
    if (addOnIds.length !== new Set(addOnIds).size) return jsonError('Select each add-on only once', 400)
    const existingAddOns = addOnIds.length
      ? await prisma.addOn.findMany({ where: { id: { in: addOnIds } }, select: { id: true } })
      : []
    if (existingAddOns.length !== addOnIds.length) return jsonError('A selected add-on is invalid', 400)

    const settings = await getSettings()
    const files = form
      ? form.getAll('referencePhotos').filter((entry): entry is File => entry instanceof File && entry.size > 0)
      : []
    if (files.length > 6) return jsonError('Upload up to 6 reference photos', 400)

    // Upload only after request validation; a failed database transaction removes every file.
    for (const file of files) uploadedFiles.push(await saveUpload(file, 'reference'))
    const referencePhotos = uploadedFiles.map((file) => file.url)

    const booking = await prisma.$transaction(async (tx) => {
      const duplicate = await tx.booking.findFirst({
        where: {
          clientId: user.id,
          eventDate: body.eventDate,
          status: { in: ['PENDING', 'APPROVED'] },
        },
        select: { id: true },
      })
      if (duplicate) throw new BookingRequestError('DUPLICATE_REQUEST')

      const pendingCount = await tx.booking.count({ where: { clientId: user.id, status: 'PENDING' } })
      if (pendingCount >= 3) throw new BookingRequestError('PENDING_LIMIT')

      const created = await tx.booking.create({
        data: {
          clientId: user.id,
          packageId: body.type === 'PACKAGE' ? body.packageId : null,
          type: body.type,
          eventType: eventTypeName,
          eventDate: body.eventDate,
          venue: venueName,
          venueType: body.venueType,
          venueId,
          venueIsCustom,
          occasionCategory,
          eventTypeIsCustom,
          expectedGuestCount: body.expectedGuestCount,
          preferredTheme: body.preferredTheme,
          budget: body.budget,
          budgetRange: body.budgetRange,
          notes: body.notes,
          decorWishes: body.decorWishes,
          referencePhotos: JSON.stringify(referencePhotos),
          status: 'PENDING',
          statusTimeline: JSON.stringify({ requestSent: new Date().toISOString() }),
          totalPrice: null,
          remainingBalance: null,
          cancellationAgreed: true,
          addOns: {
            create: body.selectedAddOns.map((item) => ({
              addOnId: item.addOnId,
              quantity: item.quantity,
            })),
          },
          chatThread: { create: { clientId: user.id } },
          cancellationAgreement: {
            create: {
              clientId: user.id,
              version: settings.agreementVersion,
              amount: settings.cancellationFee,
            },
          },
        },
      })
      await createNotification({
        userId: user.id,
        type: 'BOOKING_REQUEST',
        title: 'Booking request sent',
        message: `Your ${body.type === 'CUSTOM' ? 'custom event plan' : 'package booking'} for ${body.eventDate} was sent to Mr. E.`,
        referenceId: created.id,
        referenceType: 'booking',
      }, tx)
      const admins = await tx.user.findMany({ where: { role: 'MASTER_ADMIN', isActive: true }, select: { id: true } })
      for (const admin of admins) {
        await tx.notification.create({
          data: {
            userId: admin.id,
            type: 'BOOKING_REQUEST',
            title: 'New booking request',
            message: `${user.firstName} ${user.lastName} requested ${body.eventDate}.`,
            referenceId: created.id,
            referenceType: 'booking',
          },
        })
      }
      return created
    })

    return NextResponse.json({ booking }, { status: 201 })
  } catch (error) {
    await removeUploads(uploadedFiles)
    if (error instanceof BookingRequestError) {
      if (error.code === 'DUPLICATE_REQUEST') return jsonError('You already have an active request for this date', 409)
      return jsonError('You can have up to three pending booking requests', 429)
    }
    return serverError(error, 'Failed to create booking')
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getSession()
    if (!user) return jsonError('Unauthorized', 401)

    const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
    if (!parsed.success) return jsonError('Invalid booking filters', 400)
    const { status, type, date } = parsed.data
    const where: Prisma.BookingWhereInput = {}
    if (user.role === 'CLIENT') where.clientId = user.id
    if (user.role === 'SUB_ADMIN') where.status = { in: ['APPROVED', 'COMPLETED'] }
    if (status && status !== 'ALL' && user.role !== 'SUB_ADMIN') where.status = status
    if (type) where.type = type
    if (date) where.eventDate = date

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        package: true,
        client: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        addOns: { include: { addOn: true } },
        payments: user.role === 'SUB_ADMIN' ? false : { include: { receipt: true }, orderBy: { createdAt: 'desc' as const } },
        receipts: user.role === 'SUB_ADMIN' ? false : true,
        ratings: { take: 1 },
        cancellationAgreement: true,
      },
      orderBy: { eventDate: 'asc' },
    })

    const safeBookings = user.role === 'SUB_ADMIN'
      ? bookings.map((booking) => ({
          id: booking.id,
          eventType: booking.eventType,
          eventDate: booking.eventDate,
          venue: booking.venue,
          expectedGuestCount: booking.expectedGuestCount,
          preferredTheme: booking.preferredTheme,
          status: booking.status,
          package: booking.package ? { name: booking.package.name } : null,
          client: { firstName: booking.client.firstName, lastName: booking.client.lastName },
        }))
      : bookings

    if (user.role === 'SUB_ADMIN') return NextResponse.json({ bookings: safeBookings })

    const settings = await getSettings()
    const responseBookings = user.role === 'MASTER_ADMIN' || settings.showPackagePrices ? safeBookings : (safeBookings as typeof bookings).map((booking) => ({
      ...booking,
      package: booking.package ? { ...booking.package, basePrice: null } : null,
      addOns: booking.addOns?.map((item) => ({ ...item, addOn: { ...item.addOn, price: null } })) || [],
    }))
    return NextResponse.json({ bookings: responseBookings })
  } catch (error) {
    return serverError(error, 'Failed to fetch bookings')
  }
}

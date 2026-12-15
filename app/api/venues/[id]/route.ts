import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireMasterAdmin } from '@/lib/session'
import { jsonError, serverError } from '@/lib/api'
import { VENUE_TYPES, findListedOption, validateCustomText } from '@/lib/event-options'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireMasterAdmin()
    const { id } = await params

    const venue = await prisma.venue.findUnique({ where: { id } })
    if (!venue) return jsonError('Venue not found', 404)

    const body = await request.json()
    const data: { name?: string; type?: string; address?: string | null; isActive?: boolean } = {}

    if (body.name !== undefined) {
      const checked = validateCustomText(typeof body.name === 'string' ? body.name : '')
      if (!checked.ok) return jsonError(checked.error, 400)
      data.name = checked.value
    }
    if (body.type !== undefined) {
      if (!(VENUE_TYPES as readonly string[]).includes(body.type)) return jsonError('Unknown venue type', 400)
      data.type = body.type
    }
    if (body.address !== undefined) {
      const address = typeof body.address === 'string' ? body.address.trim() : ''
      data.address = address || null
    }
    if (body.isActive !== undefined) {
      if (typeof body.isActive !== 'boolean') return jsonError('isActive must be a boolean', 400)
      data.isActive = body.isActive
    }

    // The unique [name, type] pair is matched case-insensitively, the same way
    // the add route dedupes, so "Grand Ballroom" and "grand ballroom" cannot coexist.
    const nextName = data.name ?? venue.name
    const nextType = data.type ?? venue.type
    const siblings = await prisma.venue.findMany({ where: { type: nextType, id: { not: id } } })
    const clash = siblings.some((sibling) => findListedOption(sibling.name, [nextName]) === nextName)
    if (clash) return jsonError('A venue with this name already exists in this type', 400)

    const updated = await prisma.venue.update({ where: { id }, data })
    return NextResponse.json({ venue: updated })
  } catch (error) {
    return serverError(error, 'Failed to update venue')
  }
}

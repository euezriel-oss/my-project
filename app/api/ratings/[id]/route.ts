import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireMasterAdmin } from '@/lib/session'
import { jsonError, serverError } from '@/lib/api'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireMasterAdmin()
    const { id } = await params
    const { adminReply, isPublic } = await request.json()
    const existing = await prisma.rating.findUnique({ where: { id } })
    if (!existing) return jsonError('Rating not found', 404)
    const data: { adminReply?: string | null; repliedBy?: string | null; repliedAt?: Date | null; isPublic?: boolean } = {}
    if (adminReply !== undefined) {
      data.adminReply = String(adminReply || '').trim() || null
      data.repliedBy = data.adminReply ? user.id : null
      data.repliedAt = data.adminReply ? new Date() : null
    }
    if (isPublic !== undefined) data.isPublic = Boolean(isPublic)
    const rating = await prisma.$transaction(async (tx) => {
      // Same relations as GET /api/ratings: the owner UI replaces its list item
      // with this payload, so a bare row would crash the render on client.firstName.
      const updated = await tx.rating.update({
        where: { id },
        data,
        include: {
          client: { select: { firstName: true, lastName: true } },
          booking: { select: { id: true, eventDate: true, eventType: true, package: { select: { name: true } } } },
        },
      })
      if (data.adminReply && data.adminReply !== existing.adminReply) {
        await tx.notification.create({
          data: {
            userId: existing.clientId,
            type: 'RATING_REPLY',
            title: 'Mr. E replied to your feedback',
            message: data.adminReply,
            referenceId: existing.bookingId,
            referenceType: 'rating',
          },
        })
      }
      return updated
    })
    return NextResponse.json({ rating })
  } catch (error) {
    return serverError(error, 'Failed to update rating')
  }
}

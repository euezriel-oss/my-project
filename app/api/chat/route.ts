import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/session'
import { jsonError, serverError } from '@/lib/api'
import { normalizePhone } from '@/lib/phone'

export async function GET() {
  try {
    const user = await requireAuth()
    if (user.role === 'SUB_ADMIN') return jsonError('Sub admins cannot access chat', 403)
    const threads = await prisma.chatThread.findMany({
      where: user.role === 'CLIENT' ? { clientId: user.id } : {},
      include: {
        booking: { select: { id: true, eventDate: true, eventType: true, status: true, package: { select: { name: true } } } },
        client: { select: { id: true, firstName: true, lastName: true, email: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1, include: { sender: { select: { firstName: true, role: true } } } },
        _count: { select: { messages: { where: { senderId: { not: user.id }, readAt: null } } } },
      },
      orderBy: { updatedAt: 'desc' },
    })
    threads.sort((a, b) => b._count.messages - a._count.messages || b.updatedAt.getTime() - a.updatedAt.getTime())
    return NextResponse.json({ threads, unreadTotal: threads.reduce((sum, thread) => sum + thread._count.messages, 0) })
  } catch (error) {
    return serverError(error, 'Failed to load chat inbox')
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth()
    if (user.role === 'SUB_ADMIN') return jsonError('Sub admins cannot access chat', 403)
    const { bookingId, clientId, phone } = await request.json()
    // Contact inquiries carry a structured phone alongside the free-text message;
    // reject malformed numbers instead of saving them into the chat record.
    if (typeof phone === 'string' && phone.trim() && !normalizePhone(phone)) {
      return jsonError('Enter a valid international phone number', 400)
    }
    let threadClientId = user.id
    if (user.role === 'MASTER_ADMIN') {
      if (!clientId && !bookingId) return jsonError('A client or booking is required', 400)
      threadClientId = clientId
    }
    if (bookingId) {
      const booking = await prisma.booking.findUnique({ where: { id: String(bookingId) }, select: { clientId: true } })
      if (!booking) return jsonError('Booking not found', 404)
      if (user.role === 'CLIENT' && booking.clientId !== user.id) return jsonError('Access denied', 403)
      threadClientId = booking.clientId
      const thread = await prisma.chatThread.upsert({
        where: { bookingId: String(bookingId) },
        update: {},
        create: { bookingId: String(bookingId), clientId: booking.clientId },
      })
      return NextResponse.json({ thread })
    }
    if (user.role === 'CLIENT' || threadClientId) {
      const client = await prisma.user.findFirst({ where: { id: threadClientId, role: 'CLIENT', isActive: true } })
      if (!client) return jsonError('Client not found', 404)
      const existing = await prisma.chatThread.findFirst({ where: { type: 'INQUIRY', clientId: threadClientId } })
      if (existing) return NextResponse.json({ thread: existing })
      // A deterministic id keeps this a one-inquiry-per-client invariant even
      // under concurrent requests: the second create falls back to this upsert.
      const thread = await prisma.chatThread.upsert({
        where: { id: `inquiry_${threadClientId}` },
        update: {},
        create: { id: `inquiry_${threadClientId}`, type: 'INQUIRY', clientId: threadClientId },
      })
      return NextResponse.json({ thread }, { status: 201 })
    }
    return jsonError('Unable to create chat', 400)
  } catch (error) {
    return serverError(error, 'Failed to create chat thread')
  }
}

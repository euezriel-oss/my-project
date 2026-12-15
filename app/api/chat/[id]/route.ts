import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/session'
import { jsonError, serverError } from '@/lib/api'
import { saveUpload } from '@/lib/uploads'

async function getAuthorizedThread(id: string) {
  return prisma.chatThread.findUnique({ where: { id } })
}

function canAccessThread(user: { id: string; role: string }, thread: { clientId: string }) {
  return user.role === 'MASTER_ADMIN' || (user.role === 'CLIENT' && thread.clientId === user.id)
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth()
    const { id } = await params
    const thread = await getAuthorizedThread(id)
    if (!thread) return jsonError('Chat not found', 404)
    if (!canAccessThread(user, thread)) return jsonError('Access denied', 403)
    await prisma.chatMessage.updateMany({
      where: { threadId: id, senderId: { not: user.id }, readAt: null },
      data: { readAt: new Date() },
    })
    const fullThread = await prisma.chatThread.findUnique({
      where: { id },
      include: {
        booking: { select: { id: true, eventDate: true, eventType: true, status: true, detailsConfirmedAt: true, package: { select: { name: true } } } },
        client: { select: { id: true, firstName: true, lastName: true } },
        messages: {
          include: {
            sender: { select: { id: true, firstName: true, lastName: true, role: true } },
            replyTo: { select: { id: true, content: true, imageUrl: true, sender: { select: { id: true, firstName: true, lastName: true, role: true } } } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    })
    return NextResponse.json({ thread: fullThread })
  } catch (error) {
    return serverError(error, 'Failed to load messages')
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth()
    const { id } = await params
    const thread = await getAuthorizedThread(id)
    if (!thread) return jsonError('Chat not found', 404)
    if (!canAccessThread(user, thread)) return jsonError('Access denied', 403)
    const form = await request.formData()
    const content = String(form.get('content') || '').trim()
    const replyToId = String(form.get('replyToId') || '') || null
    const image = form.get('image')
    let imageUrl: string | null = null
    if (image instanceof File && image.size > 0) imageUrl = (await saveUpload(image, 'chat')).url
    if (!content && !imageUrl) return jsonError('Write a message or attach a photo', 400)
    if (content.length > 4000) return jsonError('Message is too long', 400)
    if (replyToId) {
      const reply = await prisma.chatMessage.findFirst({ where: { id: replyToId, threadId: id }, select: { id: true } })
      if (!reply) return jsonError('Reply target is invalid', 400)
    }

    const message = await prisma.$transaction(async (tx) => {
      const created = await tx.chatMessage.create({
        data: { threadId: id, senderId: user.id, content, imageUrl, replyToId },
        include: { sender: { select: { id: true, firstName: true, lastName: true, role: true } }, replyTo: true },
      })
      await tx.chatThread.update({ where: { id }, data: { updatedAt: new Date() } })
      const recipients = user.role === 'CLIENT'
        ? await tx.user.findMany({ where: { role: 'MASTER_ADMIN', isActive: true }, select: { id: true } })
        : [{ id: thread.clientId }]
      for (const recipient of recipients) {
        await tx.notification.create({
          data: {
            userId: recipient.id,
            type: 'CHAT_MESSAGE',
            title: 'New chat message',
            message: `${user.firstName}: ${content || 'Sent a photo'}`,
            referenceId: id,
            referenceType: 'chat',
          },
        })
      }
      return created
    })
    return NextResponse.json({ message }, { status: 201 })
  } catch (error) {
    return serverError(error, 'Failed to send message')
  }
}

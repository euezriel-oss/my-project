import { beforeEach, describe, expect, it } from 'vitest'
import { GET as threadDetail, POST as sendMessage } from '@/app/api/chat/[id]/route'
import { actAs, createUser, formRequest, prisma, request, resetDatabase, routeParams } from '../api-helpers'

describe('C4 chat replies', () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  it.each(['CLIENT', 'MASTER_ADMIN'] as const)('stores the logged-in %s as the reply sender', async (role) => {
    const owner = await createUser('MASTER_ADMIN', { firstName: 'Mr.', lastName: 'E' })
    const client = await createUser('CLIENT', { firstName: 'Ari', lastName: 'Santos' })
    const sender = role === 'CLIENT' ? client : owner
    const originalSender = role === 'CLIENT' ? owner : client
    const thread = await prisma.chatThread.create({ data: { clientId: client.id } })
    const original = await prisma.chatMessage.create({
      data: { threadId: thread.id, senderId: originalSender.id, content: 'Original message' },
    })
    const form = new FormData()
    form.set('content', 'Reply from the signed-in user')
    form.set('replyToId', original.id)

    actAs(sender)
    const response = await sendMessage(formRequest(`/api/chat/${thread.id}`, form), routeParams(thread.id))
    expect(response.status).toBe(201)
    const body = await response.json()
    const stored = await prisma.chatMessage.findUniqueOrThrow({ where: { id: body.message.id } })
    expect(stored.senderId).toBe(sender.id)
    expect(stored.replyToId).toBe(original.id)
  })

  it.each(['CLIENT', 'MASTER_ADMIN'] as const)('returns the original sender identity to the %s view', async (role) => {
    const owner = await createUser('MASTER_ADMIN', { firstName: 'Mr.', lastName: 'E' })
    const client = await createUser('CLIENT', { firstName: 'Ari', lastName: 'Santos' })
    const viewer = role === 'CLIENT' ? client : owner
    const originalSender = role === 'CLIENT' ? owner : client
    const thread = await prisma.chatThread.create({ data: { clientId: client.id } })
    const original = await prisma.chatMessage.create({
      data: { threadId: thread.id, senderId: originalSender.id, content: 'Original message' },
    })
    await prisma.chatMessage.create({
      data: { threadId: thread.id, senderId: viewer.id, content: 'A quoted reply', replyToId: original.id },
    })

    actAs(viewer)
    const response = await threadDetail(request(`/api/chat/${thread.id}`), routeParams(thread.id))
    expect(response.status).toBe(200)
    const body = await response.json()
    const reply = body.thread.messages.find((message: { id: string }) => message.id !== original.id)
    expect(reply.replyTo).toMatchObject({
      id: original.id,
      content: 'Original message',
      sender: {
        id: originalSender.id,
        firstName: originalSender.firstName,
        lastName: originalSender.lastName,
        role: originalSender.role,
      },
    })
  })

  it('denies sub-admin replies without storing a message', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const client = await createUser('CLIENT')
    const staff = await createUser('SUB_ADMIN')
    const thread = await prisma.chatThread.create({ data: { clientId: client.id } })
    const original = await prisma.chatMessage.create({
      data: { threadId: thread.id, senderId: owner.id, content: 'Private message' },
    })
    const form = new FormData()
    form.set('content', 'Unauthorized reply')
    form.set('replyToId', original.id)

    actAs(staff)
    const response = await sendMessage(formRequest(`/api/chat/${thread.id}`, form), routeParams(thread.id))
    expect(response.status).toBe(403)
    expect(await prisma.chatMessage.count({ where: { threadId: thread.id } })).toBe(1)
  })
})

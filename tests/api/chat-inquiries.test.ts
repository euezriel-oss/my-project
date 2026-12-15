import { beforeEach, describe, expect, it } from 'vitest'
import { POST as createThread } from '@/app/api/chat/route'
import { actAs, createUser, prisma, request, resetDatabase } from '../api-helpers'

const postJson = (body: unknown) => request('/api/chat', 'POST', body)

describe('C5 inquiry threads from the chat page', () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  it('opens one inquiry per client even when the button is used twice', async () => {
    const client = await createUser('CLIENT')
    actAs(client)
    const first = await createThread(postJson({}))
    expect(first.status).toBe(201)
    const firstBody = await first.json()
    expect(firstBody.thread).toMatchObject({ type: 'INQUIRY', clientId: client.id })

    const second = await createThread(postJson({}))
    const secondBody = await second.json()
    expect(secondBody.thread.id).toBe(firstBody.thread.id)
    expect(await prisma.chatThread.count({ where: { type: 'INQUIRY', clientId: client.id } })).toBe(1)
  })

  it('lets the owner start an inquiry with any client and reuses it', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const client = await createUser('CLIENT', { firstName: 'Ari', lastName: 'Santos' })
    actAs(owner)
    const first = await createThread(postJson({ clientId: client.id }))
    expect(first.status).toBe(201)
    const firstBody = await first.json()
    expect(firstBody.thread).toMatchObject({ type: 'INQUIRY', clientId: client.id })

    const second = await createThread(postJson({ clientId: client.id }))
    const secondBody = await second.json()
    expect(secondBody.thread.id).toBe(firstBody.thread.id)
    expect(await prisma.chatThread.count({ where: { type: 'INQUIRY', clientId: client.id } })).toBe(1)
  })

  it('rejects an owner inquiry for a missing client', async () => {
    const owner = await createUser('MASTER_ADMIN')
    actAs(owner)
    const response = await createThread(postJson({ clientId: 'does-not-exist' }))
    expect(response.status).toBe(404)
  })

  it('keeps sub-admins out of inquiry creation', async () => {
    const client = await createUser('CLIENT')
    const staff = await createUser('SUB_ADMIN')
    actAs(staff)
    const response = await createThread(postJson({ clientId: client.id }))
    expect(response.status).toBe(403)
    expect(await prisma.chatThread.count()).toBe(0)
  })
})

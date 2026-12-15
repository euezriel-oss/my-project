import { beforeEach, describe, expect, it } from 'vitest'
import { POST as createThread } from '@/app/api/chat/route'
import { actAs, createUser, request, resetDatabase } from '../api-helpers'

describe('contact inquiry phone validation', () => {
  beforeEach(async () => resetDatabase())

  it('rejects an invalid inquiry phone before creating a thread', async () => {
    const client = await createUser('CLIENT')
    actAs(client)
    const response = await createThread(request('/api/chat', 'POST', { phone: '0977abc2707' }))
    expect(response.status).toBe(400)
    expect((await response.json()).error).toMatch(/valid (?:international )?phone/i)
  })

  it('accepts a valid international inquiry phone and opens the inquiry thread', async () => {
    const client = await createUser('CLIENT')
    actAs(client)
    const response = await createThread(request('/api/chat', 'POST', { phone: '+1 (202) 555-0123' }))
    expect(response.status).toBe(201)
    const { thread } = await response.json()
    expect(thread.type).toBe('INQUIRY')
    expect(thread.clientId).toBe(client.id)
  })

  it('still opens a thread when no phone is supplied', async () => {
    const client = await createUser('CLIENT')
    actAs(client)
    const response = await createThread(request('/api/chat', 'POST', {}))
    expect(response.status).toBe(201)
  })
})

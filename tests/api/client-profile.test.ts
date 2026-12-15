import { beforeEach, describe, expect, it } from 'vitest'
import { PATCH as updateProfile } from '@/app/api/client/profile/route'
import { actAs, anonymous, createUser, prisma, request, resetDatabase } from '../api-helpers'

describe('client profile phone update', () => {
  beforeEach(async () => resetDatabase())

  it('rejects anonymous requests', async () => {
    anonymous()
    const response = await updateProfile(request('/api/client/profile', 'PATCH', {
      firstName: 'Ana',
      lastName: 'Client',
      phone: '+639771862707',
    }))
    expect(response.status).toBe(401)
  })

  it('rejects non-client roles', async () => {
    const owner = await createUser('MASTER_ADMIN')
    actAs(owner)
    const response = await updateProfile(request('/api/client/profile', 'PATCH', {
      firstName: 'Owner',
      lastName: 'Example',
      phone: '+639771862707',
    }))
    expect(response.status).toBe(403)
  })

  it('stores an international phone in E.164 format for the signed-in client', async () => {
    const client = await createUser('CLIENT')
    actAs(client)
    const response = await updateProfile(request('/api/client/profile', 'PATCH', {
      firstName: 'Ana',
      lastName: 'Reyes',
      phone: '+1 (202) 555-0123',
    }))
    expect(response.status).toBe(200)
    const updated = await prisma.user.findUnique({ where: { id: client.id } })
    expect(updated?.phone).toBe('+12025550123')
    expect(updated?.firstName).toBe('Ana')
    expect(updated?.lastName).toBe('Reyes')
  })

  it('rejects invalid phone numbers', async () => {
    const client = await createUser('CLIENT', { phone: '09771862707' })
    actAs(client)
    const response = await updateProfile(request('/api/client/profile', 'PATCH', {
      firstName: 'Ana',
      lastName: 'Reyes',
      phone: '0977abc2707',
    }))
    expect(response.status).toBe(400)
    expect((await response.json()).error).toMatch(/valid (?:international )?phone/i)
    const unchanged = await prisma.user.findUnique({ where: { id: client.id } })
    expect(unchanged?.phone).toBe('09771862707')
  })

  it('conflicts when another account holds the equivalent legacy Philippine number', async () => {
    await createUser('CLIENT', { phone: '09771862707' })
    const client = await createUser('CLIENT')
    actAs(client)
    const response = await updateProfile(request('/api/client/profile', 'PATCH', {
      firstName: 'Ana',
      lastName: 'Reyes',
      phone: '+63 977 186 2707',
    }))
    expect(response.status).toBe(409)
    expect((await response.json()).error).toMatch(/phone.*already/i)
  })

  it('allows a client to keep their own equivalent number', async () => {
    const client = await createUser('CLIENT', { phone: '09771862707' })
    actAs(client)
    const response = await updateProfile(request('/api/client/profile', 'PATCH', {
      firstName: 'Ana',
      lastName: 'Reyes',
      phone: '+639771862707',
    }))
    expect(response.status).toBe(200)
    const updated = await prisma.user.findUnique({ where: { id: client.id } })
    expect(updated?.phone).toBe('+639771862707')
  })
})

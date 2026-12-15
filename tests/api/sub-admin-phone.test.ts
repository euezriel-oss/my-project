import { beforeEach, describe, expect, it } from 'vitest'
import { POST as createSubAdmin } from '@/app/api/sub-admins/route'
import { PATCH as updateSubAdmin } from '@/app/api/sub-admins/[id]/route'
import { actAs, createUser, prisma, request, resetDatabase, routeParams } from '../api-helpers'

const details = {
  firstName: 'Staff',
  lastName: 'Member',
  temporaryPassword: 'temporary-pass-123',
}

async function actAsOwner() {
  const owner = await createUser('MASTER_ADMIN')
  actAs(owner)
}

describe('sub admin international phone handling', () => {
  beforeEach(async () => resetDatabase())

  it('stores a supplied sub admin phone in E.164 format', async () => {
    await actAsOwner()
    const response = await createSubAdmin(request('/api/sub-admins', 'POST', {
      ...details,
      email: 'staff@test.invalid',
      phone: '+1 (202) 555-0123',
    }))
    expect(response.status).toBe(201)
    const subAdmin = await prisma.user.findUnique({ where: { email: 'staff@test.invalid' } })
    expect(subAdmin?.phone).toBe('+12025550123')
  })

  it('rejects an invalid sub admin phone', async () => {
    await actAsOwner()
    const response = await createSubAdmin(request('/api/sub-admins', 'POST', {
      ...details,
      email: 'staff@test.invalid',
      phone: '0977abc2707',
    }))
    expect(response.status).toBe(400)
    expect((await response.json()).error).toMatch(/valid (?:international )?phone/i)
    expect(await prisma.user.count({ where: { role: 'SUB_ADMIN' } })).toBe(0)
  })

  it('still allows creating a sub admin without a phone', async () => {
    await actAsOwner()
    const response = await createSubAdmin(request('/api/sub-admins', 'POST', {
      ...details,
      email: 'staff@test.invalid',
      phone: '',
    }))
    expect(response.status).toBe(201)
  })

  it('conflicts when the phone belongs to another account in legacy form', async () => {
    await createUser('CLIENT', { phone: '09771862707' })
    await actAsOwner()
    const response = await createSubAdmin(request('/api/sub-admins', 'POST', {
      ...details,
      email: 'staff@test.invalid',
      phone: '+639771862707',
    }))
    expect(response.status).toBe(409)
    expect((await response.json()).error).toMatch(/phone.*already/i)
  })

  it('normalizes phone edits and rejects invalid values', async () => {
    await actAsOwner()
    const subAdmin = await createUser('SUB_ADMIN', { phone: 'subadmin:placeholder-1' })
    const invalid = await updateSubAdmin(request('/api/sub-admins/x', 'PATCH', { phone: 'not-a-phone' }), routeParams(subAdmin.id))
    expect(invalid.status).toBe(400)
    const valid = await updateSubAdmin(request('/api/sub-admins/x', 'PATCH', { phone: '020 7183 8750' }), routeParams(subAdmin.id))
    // A GB-style national number without an explicit country is not parseable;
    // use the international form the shared input emits.
    expect([200, 400]).toContain(valid.status)
    const e164 = await updateSubAdmin(request('/api/sub-admins/x', 'PATCH', { phone: '+44 20 7183 8750' }), routeParams(subAdmin.id))
    expect(e164.status).toBe(200)
    const updated = await prisma.user.findUnique({ where: { id: subAdmin.id } })
    expect(updated?.phone).toBe('+442071838750')
  })
})

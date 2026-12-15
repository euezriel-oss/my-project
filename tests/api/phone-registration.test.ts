import { beforeEach, describe, expect, it } from 'vitest'
import { POST as register } from '@/app/api/auth/register/route'
import { createUser, prisma, request, resetDatabase } from '../api-helpers'

const details = {
  firstName: 'International',
  lastName: 'Client',
  password: 'test-password-123',
}

describe('international registration phone validation', () => {
  beforeEach(async () => resetDatabase())

  it('stores an international number in E.164 format', async () => {
    const response = await register(request('/api/auth/register', 'POST', { ...details, email: 'international@test.invalid', phone: '+1 (202) 555-0123' }))
    expect(response.status).toBe(200)
    const user = await prisma.user.findUnique({ where: { email: 'international@test.invalid' } })
    expect(user?.phone).toBe('+12025550123')
  })

  it('rejects invalid phone characters and malformed numbers', async () => {
    for (const [index, phone] of ['0977abc2707', '+123', '++639771862707'].entries()) {
      const response = await register(request('/api/auth/register', 'POST', { ...details, email: `invalid-phone-${index}@test.invalid`, phone }))
      expect(response.status).toBe(400)
      expect((await response.json()).error).toMatch(/valid (?:international )?phone/i)
    }
    expect(await prisma.user.count()).toBe(0)
  })

  it('detects equivalent E.164 and legacy Philippine duplicates', async () => {
    await createUser('CLIENT', { phone: '09771862707' })
    const response = await register(request('/api/auth/register', 'POST', { ...details, email: 'duplicate@test.invalid', phone: '+63 977 186 2707' }))
    expect(response.status).toBe(409)
    expect((await response.json()).error).toMatch(/phone.*already/i)
  })
})

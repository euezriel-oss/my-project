import { beforeEach, describe, expect, it } from 'vitest'
import { convertLegacyPhones } from '@/lib/convert-phones'
import { createUser, prisma, resetDatabase } from '../api-helpers'

describe('one-time legacy phone conversion', () => {
  beforeEach(async () => resetDatabase())

  it('converts legacy Philippine numbers to E.164', async () => {
    const client = await createUser('CLIENT', { phone: '0977 186 2707' })
    const result = await convertLegacyPhones()
    expect(result.converted).toBe(1)
    const updated = await prisma.user.findUnique({ where: { id: client.id } })
    expect(updated?.phone).toBe('+639771862707')
  })

  it('is idempotent on a second run', async () => {
    await createUser('CLIENT', { phone: '09771862707' })
    await convertLegacyPhones()
    const second = await convertLegacyPhones()
    expect(second.converted).toBe(0)
    expect(second.skipped).toBe(0)
  })

  it('skips unconvertible values such as staff placeholders without changing them', async () => {
    const staff = await createUser('SUB_ADMIN', { phone: 'subadmin:placeholder-1' })
    const result = await convertLegacyPhones()
    expect(result.converted).toBe(0)
    expect(result.skipped).toBe(1)
    const unchanged = await prisma.user.findUnique({ where: { id: staff.id } })
    expect(unchanged?.phone).toBe('subadmin:placeholder-1')
  })

  it('reports an equivalent E.164 duplicate instead of overwriting it', async () => {
    const legacy = await createUser('CLIENT', { phone: '09771862707' })
    await createUser('CLIENT', { phone: '+639771862707' })
    const result = await convertLegacyPhones()
    expect(result.converted).toBe(0)
    expect(result.duplicates).toEqual([legacy.id])
    const unchanged = await prisma.user.findUnique({ where: { id: legacy.id } })
    expect(unchanged?.phone).toBe('09771862707')
  })
})

import { prisma } from '@/lib/prisma'
import { normalizePhone, phoneStorageCandidates } from '@/lib/phone'

export interface PhoneConversionResult {
  converted: number
  skipped: number
  /** User ids whose legacy number duplicates another account's E.164 number. */
  duplicates: string[]
}

/**
 * One-time conversion of pre-international phone values to E.164.
 * Idempotent: values already in E.164 are untouched. Values that cannot be
 * parsed (staff `subadmin:` placeholders, malformed legacy text) are left as-is
 * and counted as skipped. A legacy number equivalent to another account's
 * E.164 number is reported, never overwritten, so the unique constraint and
 * one-account-per-phone invariant both survive the conversion.
 */
export async function convertLegacyPhones(): Promise<PhoneConversionResult> {
  const users = await prisma.user.findMany({ select: { id: true, phone: true } })
  const result: PhoneConversionResult = { converted: 0, skipped: 0, duplicates: [] }

  for (const user of users) {
    if (/^\+[1-9]\d{1,14}$/.test(user.phone)) continue
    const phone = normalizePhone(user.phone)
    if (!phone) {
      result.skipped += 1
      continue
    }
    const candidates = phoneStorageCandidates(phone).filter((candidate) => candidate !== user.phone)
    const duplicate = await prisma.user.findFirst({
      where: { phone: { in: candidates }, id: { not: user.id } },
      select: { id: true },
    })
    if (duplicate) {
      result.duplicates.push(user.id)
      continue
    }
    await prisma.user.update({ where: { id: user.id }, data: { phone } })
    result.converted += 1
  }

  return result
}

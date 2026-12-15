import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { AuthError, handleError, requireAuth } from '@/lib/session'
import { normalizePhone, phoneStorageCandidates } from '@/lib/phone'

const profileSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(80),
  lastName: z.string().trim().min(1, 'Last name is required').max(80),
  phone: z.string().trim().min(1, 'Phone number is required').max(32),
})

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth()
    if (user.role !== 'CLIENT') throw new AuthError('Client access required', 403)

    const body = await request.json().catch(() => null)
    const parsed = profileSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Please check your details' }, { status: 400 })
    }
    const { firstName, lastName } = parsed.data

    const phone = normalizePhone(parsed.data.phone)
    if (!phone) {
      return NextResponse.json({ error: 'Enter a valid international phone number' }, { status: 400 })
    }

    const duplicate = await prisma.user.findFirst({
      where: { phone: { in: phoneStorageCandidates(phone) }, id: { not: user.id } },
    })
    if (duplicate) {
      return NextResponse.json({ error: 'Phone number is already registered' }, { status: 409 })
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { firstName, lastName, phone },
    })

    return NextResponse.json({
      user: {
        id: updated.id,
        email: updated.email,
        firstName: updated.firstName,
        lastName: updated.lastName,
        phone: updated.phone,
      },
    })
  } catch (error) {
    const { status, body } = handleError(error, 'Could not update profile')
    return NextResponse.json(body, { status })
  }
}

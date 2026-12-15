import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { setSessionCookie } from '@/lib/session'
import { checkRateLimit, clientIp } from '@/lib/rateLimit'
import { normalizePhone, phoneStorageCandidates } from '@/lib/phone'

const registerSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(254),
  phone: z.string().trim().min(1, 'Phone number is required').max(32),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
  firstName: z.string().trim().min(1, 'First name is required').max(80),
  lastName: z.string().trim().min(1, 'Last name is required').max(80),
})

export async function POST(request: NextRequest) {
  try {
    const ipLimit = checkRateLimit(`register:ip:${clientIp(request)}`)
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many attempts. Please wait 15 minutes and try again.' },
        { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } },
      )
    }

    const body = await request.json().catch(() => null)
    const parsed = registerSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Please check your details' }, { status: 400 })
    }
    const email = parsed.data.email.toLowerCase()
    const { password, firstName, lastName } = parsed.data

    const phone = normalizePhone(parsed.data.phone)
    if (!phone) {
      return NextResponse.json({ error: 'Enter a valid international phone number' }, { status: 400 })
    }

    const [existingEmail, existingPhone] = await Promise.all([
      prisma.user.findUnique({ where: { email } }),
      prisma.user.findFirst({ where: { phone: { in: phoneStorageCandidates(phone) } } }),
    ])
    if (existingEmail) {
      return NextResponse.json({ error: 'Email is already registered' }, { status: 409 })
    }
    if (existingPhone) {
      return NextResponse.json({ error: 'Phone number is already registered' }, { status: 409 })
    }

    const passwordHash = await bcrypt.hash(password, 10)

    const user = await prisma.user.create({
      data: {
        email,
        phone,
        passwordHash,
        firstName,
        lastName,
        role: 'CLIENT',
        mustChangePassword: false,
      },
    })

    await setSessionCookie({
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
      isActive: true,
      tokenVersion: user.tokenVersion,
    })

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    })
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

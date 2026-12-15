import { NextResponse } from 'next/server'
import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { requireMasterAdmin } from '@/lib/session'
import { jsonError, serverError } from '@/lib/api'
import { normalizePhone, phoneStorageCandidates } from '@/lib/phone'

export async function GET() {
  try {
    await requireMasterAdmin()
    const subAdmins = await prisma.user.findMany({
      where: { role: 'SUB_ADMIN' },
      select: { id: true, firstName: true, lastName: true, email: true, phone: true, isActive: true, mustChangePassword: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json({ subAdmins })
  } catch (error) {
    return serverError(error, 'Failed to load sub admins')
  }
}

export async function POST(request: Request) {
  try {
    await requireMasterAdmin()
    const { firstName, lastName, email, phone, temporaryPassword } = await request.json()
    if (!String(firstName || '').trim() || !String(lastName || '').trim() || !String(email || '').includes('@')) {
      return jsonError('First name, last name, and a valid email are required', 400)
    }
    if (String(temporaryPassword || '').length < 8) return jsonError('Temporary password must be at least 8 characters', 400)
    const normalizedEmail = String(email).trim().toLowerCase()
    const duplicate = await prisma.user.findUnique({ where: { email: normalizedEmail } })
    if (duplicate) return jsonError('Email is already registered', 409)
    // Phone is optional for staff accounts; when present it must be a valid
    // international number stored in E.164 and not shared with another account.
    let normalizedPhone: string | null = null
    if (String(phone || '').trim()) {
      normalizedPhone = normalizePhone(String(phone))
      if (!normalizedPhone) return jsonError('Enter a valid international phone number', 400)
      const phoneDuplicate = await prisma.user.findFirst({ where: { phone: { in: phoneStorageCandidates(normalizedPhone) } } })
      if (phoneDuplicate) return jsonError('Phone number is already registered', 409)
    }
    const subAdmin = await prisma.user.create({
      data: {
        firstName: String(firstName).trim(),
        lastName: String(lastName).trim(),
        email: normalizedEmail,
        phone: normalizedPhone || `subadmin:${crypto.randomUUID()}`,
        passwordHash: await bcrypt.hash(String(temporaryPassword), 12),
        role: 'SUB_ADMIN',
        mustChangePassword: true,
      },
      select: { id: true, firstName: true, lastName: true, email: true, phone: true, isActive: true, mustChangePassword: true, createdAt: true },
    })
    return NextResponse.json({ subAdmin }, { status: 201 })
  } catch (error) {
    return serverError(error, 'Failed to create sub admin')
  }
}

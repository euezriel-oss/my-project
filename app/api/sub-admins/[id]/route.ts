import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { requireMasterAdmin } from '@/lib/session'
import { jsonError, serverError } from '@/lib/api'
import { normalizePhone, phoneStorageCandidates } from '@/lib/phone'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireMasterAdmin()
    const { id } = await params
    const existing = await prisma.user.findFirst({ where: { id, role: 'SUB_ADMIN' } })
    if (!existing) return jsonError('Sub admin not found', 404)
    const body = await request.json()
    const data: Record<string, unknown> = {}
    if (body.firstName !== undefined) data.firstName = String(body.firstName).trim()
    if (body.lastName !== undefined) data.lastName = String(body.lastName).trim()
    if (body.email !== undefined) data.email = String(body.email).trim().toLowerCase()
    if (body.phone !== undefined && String(body.phone).trim()) {
      const phone = normalizePhone(String(body.phone))
      if (!phone) return jsonError('Enter a valid international phone number', 400)
      const duplicate = await prisma.user.findFirst({
        where: { phone: { in: phoneStorageCandidates(phone) }, id: { not: id } },
      })
      if (duplicate) return jsonError('Phone number is already registered', 409)
      data.phone = phone
    }
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive)
    if (body.temporaryPassword) {
      if (String(body.temporaryPassword).length < 8) return jsonError('Temporary password must be at least 8 characters', 400)
      data.passwordHash = await bcrypt.hash(String(body.temporaryPassword), 12)
      data.mustChangePassword = true
      // Revoke every session issued before the reset, same as a user-initiated
      // password change. getSession compares the cookie's tokenVersion to this.
      data.tokenVersion = { increment: 1 }
    }
    try {
      const subAdmin = await prisma.user.update({
        where: { id },
        data,
        select: { id: true, firstName: true, lastName: true, email: true, phone: true, isActive: true, mustChangePassword: true },
      })
      return NextResponse.json({ subAdmin })
    } catch (error) {
      if (String(error).includes('Unique')) return jsonError('Email or phone is already in use', 409)
      throw error
    }
  } catch (error) {
    return serverError(error, 'Failed to update sub admin')
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireMasterAdmin()
    const { id } = await params
    const existing = await prisma.user.findFirst({ where: { id, role: 'SUB_ADMIN' }, select: { id: true } })
    if (!existing) return jsonError('Sub admin not found', 404)
    await prisma.$transaction(async (tx) => {
      await tx.subAdminNotification.deleteMany({ where: { receiverId: id } })
      await tx.user.delete({ where: { id } })
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    return serverError(error, 'Failed to delete sub admin')
  }
}

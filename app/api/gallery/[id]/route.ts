import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireMasterAdmin } from '@/lib/session'
import { jsonError, serverError } from '@/lib/api'
import { removeUploads } from '@/lib/uploads'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireMasterAdmin()
    const { id } = await params

    const image = await prisma.galleryImage.findUnique({ where: { id } })
    if (!image) return jsonError('Image not found', 404)

    const body = await request.json()
    const { title, category, description, alt, orientation, sortOrder, isVisible } = body

    // Required fields cannot be blanked, and sortOrder must stay a real number.
    for (const [field, value] of [['Title', title], ['Category', category], ['Alt text', alt]] as const) {
      if (value !== undefined && !String(value).trim()) return jsonError(`${field} is required`, 400)
    }
    if (sortOrder !== undefined && (!Number.isFinite(Number(sortOrder)) || typeof sortOrder === 'boolean')) {
      return jsonError('Sort order must be a number', 400)
    }
    if (isVisible !== undefined && typeof isVisible !== 'boolean') {
      return jsonError('isVisible must be a boolean', 400)
    }

    const updated = await prisma.galleryImage.update({
      where: { id },
      data: {
        title: title !== undefined ? String(title).trim() : undefined,
        category: category !== undefined ? String(category).trim() : undefined,
        description: description !== undefined ? (description?.trim() || null) : undefined,
        alt: alt !== undefined ? String(alt).trim() : undefined,
        orientation: orientation !== undefined ? (orientation === 'portrait' ? 'portrait' : 'landscape') : undefined,
        sortOrder: sortOrder !== undefined ? Number(sortOrder) : undefined,
        isVisible: isVisible !== undefined ? isVisible : undefined,
      },
    })

    return NextResponse.json({ image: updated })
  } catch (error) {
    return serverError(error, 'Failed to update gallery image')
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireMasterAdmin()
    const { id } = await params

    const image = await prisma.galleryImage.findUnique({ where: { id } })
    if (!image) return jsonError('Image not found', 404)

    await prisma.galleryImage.delete({ where: { id } })

    // Remove the file after DB deletion
    await removeUploads([{ url: `/api/files/gallery/${image.file}`, bytes: 0, type: '' }])

    return NextResponse.json({ success: true })
  } catch (error) {
    return serverError(error, 'Failed to delete gallery image')
  }
}

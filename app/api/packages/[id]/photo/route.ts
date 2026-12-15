import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireMasterAdmin } from '@/lib/session'
import { jsonError, serverError } from '@/lib/api'
import { removeUploads, saveUpload, type SavedUpload } from '@/lib/uploads'

const MAX_ALT_LENGTH = 300

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireMasterAdmin()
    const { id } = await params
    const pkg = await prisma.eventPackage.findUnique({ where: { id } })
    if (!pkg) return jsonError('Package not found', 404)

    const form = await request.formData()
    const image = form.get('image')
    const altInput = form.get('alt')
    const alt = altInput === null ? pkg.photoAlt : String(altInput).trim()
    if (alt && alt.length > MAX_ALT_LENGTH) return jsonError(`Alt text must be ${MAX_ALT_LENGTH} characters or fewer`, 400)

    let saved: SavedUpload | null = null
    if (image instanceof File && image.size > 0) {
      try {
        saved = await saveUpload(image, 'package')
      } catch (error) {
        return jsonError(error instanceof Error ? error.message : 'Invalid image', 400)
      }
    }
    if (!saved && altInput === null) return jsonError('Choose a photo or update the alt text', 400)

    try {
      const updated = await prisma.eventPackage.update({
        where: { id },
        data: { ...(saved ? { photoUrl: saved.url } : {}), photoAlt: alt || null },
      })
      // The old file is removed only after the new reference is stored.
      if (saved && pkg.photoUrl && pkg.photoUrl !== saved.url) {
        await removeUploads([{ url: pkg.photoUrl, bytes: 0, type: '' }])
      }
      return NextResponse.json({ package: updated })
    } catch (error) {
      if (saved) await removeUploads([saved])
      throw error
    }
  } catch (error) {
    return serverError(error, 'Failed to update package photo')
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireMasterAdmin()
    const { id } = await params
    const pkg = await prisma.eventPackage.findUnique({ where: { id } })
    if (!pkg) return jsonError('Package not found', 404)
    const updated = await prisma.eventPackage.update({ where: { id }, data: { photoUrl: null, photoAlt: null } })
    if (pkg.photoUrl) await removeUploads([{ url: pkg.photoUrl, bytes: 0, type: '' }])
    return NextResponse.json({ package: updated })
  } catch (error) {
    return serverError(error, 'Failed to remove package photo')
  }
}

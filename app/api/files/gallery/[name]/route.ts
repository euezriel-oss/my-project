import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { privateUploadPath } from '@/lib/uploads'
import fs from 'fs/promises'
import path from 'path'

const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

const SAFE_NAME = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/

/**
 * Serves gallery photos. Uploaded files live in the private upload dir; the
 * seeded photos still live under public/images/gallery. In both cases the row
 * in GalleryImage is the allow-list, so a deleted image stops serving.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params

  try {
    if (typeof name !== 'string' || !SAFE_NAME.test(name) || name.includes('..')) {
      return new NextResponse('Not found', { status: 404 })
    }

    const image = await prisma.galleryImage.findUnique({ where: { file: name } })
    if (!image) return new NextResponse('Not found', { status: 404 })

    // Hiding an image must hide its bytes too, not just its gallery listing:
    // filenames are guessable from previously public URLs.
    if (!image.isVisible) {
      const user = await getSession()
      if (user?.role !== 'MASTER_ADMIN') return new NextResponse('Not found', { status: 404 })
    }

    const candidates = [
      path.join(process.cwd(), 'public', 'images', 'gallery', name),
      privateUploadPath('gallery', name),
    ]

    let fileBuffer: Buffer | null = null
    for (const candidate of candidates) {
      try {
        fileBuffer = await fs.readFile(candidate)
        break
      } catch {
        // try the next location
      }
    }
    if (!fileBuffer) return new NextResponse('Not found', { status: 404 })

    const ext = name.split('.').pop()?.toLowerCase() || ''
    const contentType = CONTENT_TYPES[ext] || 'application/octet-stream'

    return new NextResponse(new Uint8Array(fileBuffer), {
      headers: {
        'Content-Type': contentType,
        'Content-Length': fileBuffer.length.toString(),
        'Content-Disposition': `inline; filename="${name}"`,
        'Cache-Control': 'public, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    console.error('Failed to serve gallery image:', error)
    return new NextResponse('Not found', { status: 404 })
  }
}

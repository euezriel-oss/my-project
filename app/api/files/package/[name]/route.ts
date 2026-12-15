import { NextRequest, NextResponse } from 'next/server'
import { createReadStream } from 'fs'
import { stat } from 'fs/promises'
import { Readable } from 'stream'
import { prisma } from '@/lib/prisma'
import { jsonError, serverError } from '@/lib/api'
import { privateUploadPath, privateUploadUrl } from '@/lib/uploads'

export const runtime = 'nodejs'

const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

// Package photos are public catalog images. Only files currently referenced by
// a package are served, so nothing else in the upload directory is exposed.
export async function GET(_request: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await params
    let filePath: string
    try {
      filePath = privateUploadPath('package', name)
    } catch {
      return jsonError('Photo not found', 404)
    }
    const url = privateUploadUrl('package', name)
    const referenced = await prisma.eventPackage.findFirst({ where: { photoUrl: url }, select: { id: true } })
    if (!referenced) return jsonError('Photo not found', 404)

    const fileStat = await stat(filePath).catch(() => null)
    if (!fileStat?.isFile()) return jsonError('Photo not found', 404)
    const contentType = CONTENT_TYPES[name.split('.').pop()?.toLowerCase() || '']
    if (!contentType) return jsonError('Photo not found', 404)

    const stream = Readable.toWeb(createReadStream(filePath)) as ReadableStream<Uint8Array>
    return new NextResponse(stream, {
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(fileStat.size),
        'Content-Disposition': `inline; filename="${name}"`,
        'Cache-Control': 'public, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    return serverError(error, 'Failed to load package photo')
  }
}

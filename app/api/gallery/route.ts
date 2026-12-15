import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requireMasterAdmin } from '@/lib/session'
import { jsonError, serverError } from '@/lib/api'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category') || undefined

    // Hidden images are owner-only; the public endpoint never exposes them.
    let includeHidden = false
    if (searchParams.get('includeHidden') === 'true') {
      const user = await getSession()
      includeHidden = user?.role === 'MASTER_ADMIN'
    }

    const where: Record<string, unknown> = {}
    if (!includeHidden) where.isVisible = true
    if (category && category !== 'All') where.category = category

    const images = await prisma.galleryImage.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    })

    return NextResponse.json({ images })
  } catch (error) {
    return serverError(error, 'Failed to fetch gallery images')
  }
}

export async function POST(request: Request) {
  try {
    await requireMasterAdmin()

    const form = await request.formData()
    const file = form.get('image') as File | null
    const title = String(form.get('title') || '').trim()
    const category = String(form.get('category') || '').trim()
    const description = String(form.get('description') || '').trim() || null
    const alt = String(form.get('alt') || '').trim()
    const orientation = String(form.get('orientation') || 'landscape')

    if (!file) return jsonError('Image file is required')
    if (!title) return jsonError('Title is required')
    if (!category) return jsonError('Category is required')
    if (!alt) return jsonError('Alt text is required')

    // Validate file type and size
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      return jsonError('Images must be JPG, PNG, or WEBP')
    }
    if (file.size > 5 * 1024 * 1024) {
      return jsonError('Images must be 5 MB or smaller')
    }

    const { saveUpload } = await import('@/lib/uploads')
    let saved: Awaited<ReturnType<typeof saveUpload>>
    try {
      saved = await saveUpload(file, 'gallery')
    } catch (error) {
      return jsonError(error instanceof Error ? error.message : 'Failed to save upload')
    }
    const savedName = saved.url.split('/').pop()
    if (!savedName) return jsonError('Failed to save upload', 500)

    // Determine next sortOrder
    const maxOrder = await prisma.galleryImage.aggregate({
      where: { isVisible: true },
      _max: { sortOrder: true },
    })
    const nextOrder = (maxOrder._max.sortOrder ?? -1) + 1

    const image = await prisma.galleryImage.create({
      data: {
        file: savedName,
        title,
        category,
        description,
        alt,
        orientation: orientation === 'portrait' ? 'portrait' : 'landscape',
        sortOrder: nextOrder,
        isVisible: true,
      },
    })

    return NextResponse.json({ image }, { status: 201 })
  } catch (error) {
    return serverError(error, 'Failed to create gallery image')
  }
}

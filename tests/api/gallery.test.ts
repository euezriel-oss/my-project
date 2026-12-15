import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { readFile } from 'node:fs/promises'
import {
  actAs,
  anonymous,
  createUser,
  formRequest,
  prisma,
  request,
  resetDatabase,
  routeParams,
} from '../api-helpers'
import { GET as listImages, POST as createImage } from '@/app/api/gallery/route'
import { PATCH as updateImage, DELETE as deleteImage } from '@/app/api/gallery/[id]/route'
import { GET as serveImage } from '@/app/api/files/gallery/[name]/route'
import { privateUploadPath } from '@/lib/uploads'

function jpeg(): File {
  return new File([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46])], 'photo.jpg', { type: 'image/jpeg' })
}

function uploadForm(overrides: Record<string, string> = {}): FormData {
  const form = new FormData()
  form.set('image', jpeg())
  form.set('title', 'Floral Arch')
  form.set('category', 'Ceremony')
  form.set('alt', 'White floral arch at the ceremony aisle')
  form.set('description', 'A styled ceremony arch')
  form.set('orientation', 'portrait')
  for (const [key, value] of Object.entries(overrides)) form.set(key, value)
  return form
}

describe('A2 gallery management', () => {
  beforeEach(async () => { await resetDatabase() })
  afterEach(async () => { await anonymous() })

  it('owner uploads an image that appears publicly and serves its bytes', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)

    const created = await createImage(formRequest('/api/gallery', uploadForm()))
    expect(created.status).toBe(201)
    const { image } = await created.json()
    expect(image.file).toMatch(/^gallery-/)
    expect(image.title).toBe('Floral Arch')
    expect(image.isVisible).toBe(true)

    await anonymous()
    const listed = await listImages(new Request('http://test/api/gallery'))
    const { images } = await listed.json()
    expect(images.map((img: { id: string }) => img.id)).toContain(image.id)

    const served = await serveImage(new Request(`http://test/api/files/gallery/${image.file}`) as never, routeParams(image.file, 'name'))
    expect(served.status).toBe(200)
    expect(served.headers.get('content-type')).toBe('image/jpeg')

    // The bytes really landed on disk.
    const bytes = await readFile(privateUploadPath('gallery', image.file))
    expect(bytes.length).toBeGreaterThan(0)
  })

  it('requires title, category and alt text', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)

    const missingAlt = uploadForm()
    missingAlt.set('alt', '   ')
    const response = await createImage(formRequest('/api/gallery', missingAlt))
    expect(response.status).toBe(400)
    expect((await response.json()).error).toMatch(/alt/i)
    expect(await prisma.galleryImage.count()).toBe(0)
  })

  it('rejects unsupported types and files over 5 MB', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)

    const gif = uploadForm()
    gif.set('image', new File([Buffer.from('GIF89a')], 'a.gif', { type: 'image/gif' }))
    expect((await createImage(formRequest('/api/gallery', gif))).status).toBe(400)

    const big = uploadForm()
    big.set('image', new File([Buffer.alloc(5 * 1024 * 1024 + 1)], 'big.jpg', { type: 'image/jpeg' }))
    expect((await createImage(formRequest('/api/gallery', big))).status).toBe(400)
    expect(await prisma.galleryImage.count()).toBe(0)
  })

  it('hidden images are excluded publicly but visible to the owner', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)
    const created = await createImage(formRequest('/api/gallery', uploadForm()))
    const { image } = await created.json()

    await updateImage(new Request(`http://test/api/gallery/${image.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isVisible: false }),
    }) as never, routeParams(image.id))

    await anonymous()
    const publicList = await listImages(new Request('http://test/api/gallery'))
    expect((await publicList.json()).images).toHaveLength(0)

    // Asking for hidden images without an owner session must not leak them.
    const sneaky = await listImages(new Request('http://test/api/gallery?includeHidden=true'))
    expect((await sneaky.json()).images).toHaveLength(0)

    await actAs(owner)
    const ownerList = await listImages(new Request('http://test/api/gallery?includeHidden=true'))
    expect((await ownerList.json()).images).toHaveLength(1)
  })

  it('updates metadata and reorders images', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)
    const created = await createImage(formRequest('/api/gallery', uploadForm()))
    const { image } = await created.json()

    const response = await updateImage(new Request(`http://test/api/gallery/${image.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Updated Title', category: 'Details', sortOrder: 7 }),
    }) as never, routeParams(image.id))

    expect(response.status).toBe(200)
    const { image: updated } = await response.json()
    expect(updated.title).toBe('Updated Title')
    expect(updated.category).toBe('Details')
    expect(updated.sortOrder).toBe(7)
    expect(updated.alt).toBe(image.alt)
  })

  it('deletes the row and its uploaded file', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)
    const created = await createImage(formRequest('/api/gallery', uploadForm()))
    const { image } = await created.json()
    const filePath = privateUploadPath('gallery', image.file)

    const response = await deleteImage(new Request(`http://test/api/gallery/${image.id}`, { method: 'DELETE' }) as never, routeParams(image.id))
    expect(response.status).toBe(200)
    expect(await prisma.galleryImage.count()).toBe(0)
    await expect(readFile(filePath)).rejects.toThrow()

    const served = await serveImage(new Request(`http://test/api/files/gallery/${image.file}`) as never, routeParams(image.file, 'name'))
    expect(served.status).toBe(404)
  })

  it('rejects blanking required fields and non-numeric sortOrder on update', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)
    const created = await createImage(formRequest('/api/gallery', uploadForm()))
    const { image } = await created.json()

    for (const body of [{ title: '   ' }, { category: '' }, { alt: ' ' }, { sortOrder: 'abc' }]) {
      const response = await updateImage(new Request(`http://test/api/gallery/${image.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      }) as never, routeParams(image.id))
      expect(response.status).toBe(400)
    }

    const unchanged = await prisma.galleryImage.findUnique({ where: { id: image.id } })
    expect(unchanged?.title).toBe('Floral Arch')
    expect(unchanged?.alt).toBe(image.alt)
  })

  it('refuses clients and sub-admins on every mutating route', async () => {
    const owner = await createUser('MASTER_ADMIN')
    await actAs(owner)
    const created = await createImage(formRequest('/api/gallery', uploadForm()))
    const { image } = await created.json()

    for (const role of ['CLIENT', 'SUB_ADMIN'] as const) {
      const user = await createUser(role)
      await actAs(user)

      expect((await createImage(formRequest('/api/gallery', uploadForm()))).status).toBe(403)
      expect((await updateImage(new Request(`http://test/api/gallery/${image.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Nope' }),
      }) as never, routeParams(image.id))).status).toBe(403)
      expect((await deleteImage(new Request(`http://test/api/gallery/${image.id}`, { method: 'DELETE' }) as never, routeParams(image.id))).status).toBe(403)
    }

    expect(await prisma.galleryImage.count()).toBe(1)
  })

  it('serves seeded public photos through the route while their row exists', async () => {
    const image = await prisma.galleryImage.create({
      data: { file: 'her-vow-card-with-rings.jpg', title: 'Vows', category: 'Details', alt: 'Vow card with rings', orientation: 'portrait' },
    })

    const served = await serveImage(new Request('http://test/api/files/gallery/her-vow-card-with-rings.jpg') as never, routeParams('her-vow-card-with-rings.jpg', 'name'))
    expect(served.status).toBe(200)
    expect(served.headers.get('content-type')).toBe('image/jpeg')

    await prisma.galleryImage.delete({ where: { id: image.id } })
    const gone = await serveImage(new Request('http://test/api/files/gallery/her-vow-card-with-rings.jpg') as never, routeParams('her-vow-card-with-rings.jpg', 'name'))
    expect(gone.status).toBe(404)
  })

  it('rejects unknown and unsafe filenames', async () => {
    const unknown = await serveImage(new Request('http://test/api/files/gallery/not-there.jpg') as never, routeParams('not-there.jpg', 'name'))
    expect(unknown.status).toBe(404)

    const unsafe = await serveImage(new Request('http://test/api/files/gallery/..secret.jpg') as never, routeParams('..secret.jpg', 'name'))
    expect(unsafe.status).toBe(404)
  })
})

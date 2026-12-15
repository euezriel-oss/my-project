import { beforeEach, describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { DELETE as removePhoto, POST as uploadPhoto } from '@/app/api/packages/[id]/photo/route'
import { GET as servePackagePhoto } from '@/app/api/files/package/[name]/route'
import { privateUploadPath } from '@/lib/uploads'
import { actAs, anonymous, createUser, formRequest, prisma, request, resetDatabase, routeParams } from '../api-helpers'

const jpeg = () => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], 'cover.jpg', { type: 'image/jpeg' })
const png = () => new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], 'cover.png', { type: 'image/png' })

async function makePackage() {
  return prisma.eventPackage.create({
    data: { name: 'Blooms', eventType: 'CIVIL', baseGuestCount: 100, inclusions: '[]' },
  })
}

async function upload(id: string, form: FormData) {
  return uploadPhoto(formRequest(`/api/packages/${id}/photo`, form), routeParams(id))
}

const filenameOf = (url: string) => url.split('/').pop() || ''

describe('A1 package photo management', () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  it('uploads a photo with alt text and serves it publicly', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const pkg = await makePackage()
    actAs(owner)
    const form = new FormData()
    form.set('image', jpeg())
    form.set('alt', 'White roses on a civil wedding aisle')
    const response = await upload(pkg.id, form)
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.package.photoAlt).toBe('White roses on a civil wedding aisle')
    expect(body.package.photoUrl).toMatch(/^\/api\/files\/package\//)
    expect(existsSync(privateUploadPath('package', filenameOf(body.package.photoUrl)))).toBe(true)

    anonymous()
    const served = await servePackagePhoto(request(body.package.photoUrl), { params: Promise.resolve({ name: filenameOf(body.package.photoUrl) }) })
    expect(served.status).toBe(200)
    expect(served.headers.get('Content-Type')).toBe('image/jpeg')
  })

  it('replaces the photo and removes the previous file', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const pkg = await makePackage()
    actAs(owner)
    const first = new FormData()
    first.set('image', jpeg())
    first.set('alt', 'First cover')
    const firstBody = await (await upload(pkg.id, first)).json()
    const oldPath = privateUploadPath('package', filenameOf(firstBody.package.photoUrl))

    const second = new FormData()
    second.set('image', png())
    second.set('alt', 'Replacement cover')
    const secondBody = await (await upload(pkg.id, second)).json()
    expect(secondBody.package.photoAlt).toBe('Replacement cover')
    expect(secondBody.package.photoUrl).not.toBe(firstBody.package.photoUrl)
    expect(existsSync(oldPath)).toBe(false)
    expect(existsSync(privateUploadPath('package', filenameOf(secondBody.package.photoUrl)))).toBe(true)
  })

  it('rejects gif uploads and oversized files', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const pkg = await makePackage()
    actAs(owner)
    const gif = new FormData()
    gif.set('image', new File([new Uint8Array([71, 73, 70])], 'cover.gif', { type: 'image/gif' }))
    expect((await upload(pkg.id, gif)).status).toBe(400)

    const oversized = new FormData()
    oversized.set('image', new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'huge.jpg', { type: 'image/jpeg' }))
    expect((await upload(pkg.id, oversized)).status).toBe(400)
    expect((await prisma.eventPackage.findUniqueOrThrow({ where: { id: pkg.id } })).photoUrl).toBeNull()
  })

  it('updates alt text without changing the photo', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const pkg = await makePackage()
    actAs(owner)
    const form = new FormData()
    form.set('image', jpeg())
    form.set('alt', 'Original alt')
    const firstBody = await (await upload(pkg.id, form)).json()

    const altOnly = new FormData()
    altOnly.set('alt', 'Better description of the same photo')
    const response = await upload(pkg.id, altOnly)
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.package.photoUrl).toBe(firstBody.package.photoUrl)
    expect(body.package.photoAlt).toBe('Better description of the same photo')
  })

  it('removes the photo and its file', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const pkg = await makePackage()
    actAs(owner)
    const form = new FormData()
    form.set('image', jpeg())
    form.set('alt', 'Temporary cover')
    const body = await (await upload(pkg.id, form)).json()
    const stored = privateUploadPath('package', filenameOf(body.package.photoUrl))

    const response = await removePhoto(request(`/api/packages/${pkg.id}/photo`, 'DELETE'), routeParams(pkg.id))
    expect(response.status).toBe(200)
    const updated = await prisma.eventPackage.findUniqueOrThrow({ where: { id: pkg.id } })
    expect(updated.photoUrl).toBeNull()
    expect(updated.photoAlt).toBeNull()
    expect(existsSync(stored)).toBe(false)

    anonymous()
    const served = await servePackagePhoto(request(body.package.photoUrl), { params: Promise.resolve({ name: filenameOf(body.package.photoUrl) }) })
    expect(served.status).toBe(404)
  })

  it('blocks clients and sub-admins from photo changes', async () => {
    const client = await createUser('CLIENT')
    const pkg = await makePackage()
    actAs(client)
    const form = new FormData()
    form.set('image', jpeg())
    expect((await upload(pkg.id, form)).status).toBe(403)
    expect((await removePhoto(request(`/api/packages/${pkg.id}/photo`, 'DELETE'), routeParams(pkg.id))).status).toBe(403)
  })

  it('keeps existing packages without photos working', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const pkg = await makePackage()
    actAs(owner)
    const altOnly = new FormData()
    altOnly.set('alt', 'Alt before any photo exists')
    const response = await upload(pkg.id, altOnly)
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.package.photoUrl).toBeNull()
    expect(body.package.photoAlt).toBe('Alt before any photo exists')
  })
})

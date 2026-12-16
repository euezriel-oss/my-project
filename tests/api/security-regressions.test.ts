import { beforeEach, describe, expect, it } from 'vitest'
import { GET as serveGalleryImage } from '@/app/api/files/gallery/[name]/route'
import { POST as createImage } from '@/app/api/gallery/route'
import { PATCH as updateImage } from '@/app/api/gallery/[id]/route'
import { PATCH as updateSubAdmin } from '@/app/api/sub-admins/[id]/route'
import { GET as schedule } from '@/app/api/schedule/route'
import { signToken } from '@/lib/session'
import { clientIp } from '@/lib/rateLimit'
import { actAs, anonymous, createUser, formRequest, prisma, request, resetDatabase, routeParams } from '../api-helpers'

// @ts-ignore - untyped CommonJS Next config
import nextConfig from '../../next.config.js'

function uploadForm(): FormData {
  const form = new FormData()
  form.set('image', new File([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46])], 'photo.jpg', { type: 'image/jpeg' }))
  form.set('title', 'Hidden Setup')
  form.set('category', 'Ceremony')
  form.set('alt', 'A hidden ceremony setup')
  return form
}

describe('security regressions', () => {
  beforeEach(async () => { await resetDatabase() })

  it('resetting a sub-admin password invalidates their existing sessions', async () => {
    const owner = await createUser('MASTER_ADMIN')
    const staff = await createUser('SUB_ADMIN')

    actAs(staff)
    expect((await schedule(request('/api/schedule'))).status).toBe(200)

    actAs(owner)
    const reset = await updateSubAdmin(
      request(`/api/sub-admins/${staff.id}`, 'PATCH', { temporaryPassword: 'NewTempPass123' }),
      routeParams(staff.id),
    )
    expect(reset.status).toBe(200)
    const after = await prisma.user.findUnique({ where: { id: staff.id } })
    expect(after?.tokenVersion).toBe(staff.tokenVersion + 1)
    expect(after?.mustChangePassword).toBe(true)

    // The cookie issued before the reset must no longer authenticate.
    actAs(staff)
    expect((await schedule(request('/api/schedule'))).status).toBe(401)

    // A token issued after the reset still works.
    const fresh = signToken({ ...staff, tokenVersion: after!.tokenVersion })
    const testGlobal = globalThis as typeof globalThis & { __eventguruTestCookies?: Map<string, string> }
    testGlobal.__eventguruTestCookies?.set('eventguru_session', fresh)
    expect((await schedule(request('/api/schedule'))).status).toBe(200)
  })

  it('does not serve hidden gallery images to the public or to clients', async () => {
    const owner = await createUser('MASTER_ADMIN')
    actAs(owner)
    const created = await createImage(formRequest('/api/gallery', uploadForm()))
    const { image } = await created.json()
    await updateImage(request(`/api/gallery/${image.id}`, 'PATCH', { isVisible: false }), routeParams(image.id))

    const serve = () => serveGalleryImage(new Request(`http://test/api/files/gallery/${image.file}`) as never, routeParams(image.file, 'name'))

    anonymous()
    expect((await serve()).status).toBe(404)

    actAs(await createUser('CLIENT'))
    expect((await serve()).status).toBe(404)

    actAs(await createUser('SUB_ADMIN'))
    expect((await serve()).status).toBe(404)

    actAs(owner)
    expect((await serve()).status).toBe(200)
  })

  it('sets baseline security headers on every response', async () => {
    expect(typeof nextConfig.headers).toBe('function')
    const rules = await nextConfig.headers()
    const global = rules.find((rule: { source: string }) => rule.source === '/:path*')
    expect(global).toBeTruthy()
    if (!global) throw new Error('No /:path* security headers rule found')
    const headers = Object.fromEntries(global.headers.map((h: { key: string; value: string }) => [h.key.toLowerCase(), h.value]))
    expect(headers['x-content-type-options']).toBe('nosniff')
    expect(headers['x-frame-options']).toBe('DENY')
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'")
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
    expect(headers['permissions-policy']).toBeTruthy()
  })

  it('keys rate limits on the proxy-appended address, not the spoofable first hop', () => {
    const spoofed = new Request('http://test/api/auth/register', {
      headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.4' },
    })
    expect(clientIp(spoofed)).toBe('10.0.0.4')

    const direct = new Request('http://test/api/auth/register')
    expect(clientIp(direct)).toBe('local')
  })
})

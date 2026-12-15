import { randomUUID } from 'node:crypto'
import { NextRequest } from 'next/server'
import type { Prisma, User, UserRole } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { signToken } from '@/lib/session'

const testGlobal = globalThis as typeof globalThis & {
  __eventguruTestCookies?: Map<string, string>
}

export { prisma }

export async function resetDatabase() {
  if (!process.env.DATABASE_URL?.includes('eventguru-test.db')) {
    throw new Error('Tests refuse to reset anything except the explicit test database')
  }
  await prisma.$executeRawUnsafe('PRAGMA foreign_keys = OFF')
  const tables = await prisma.$queryRawUnsafe<Array<{ name: string }>>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name != '_prisma_migrations'",
  )
  for (const { name } of tables) {
    await prisma.$executeRawUnsafe(`DELETE FROM "${name.replace(/"/g, '""')}"`)
  }
  await prisma.$executeRawUnsafe('PRAGMA foreign_keys = ON')
  testGlobal.__eventguruTestCookies?.clear()
}

export async function createUser(role: UserRole = 'CLIENT', overrides: Partial<Pick<User, 'email' | 'phone' | 'firstName' | 'lastName' | 'isActive'>> = {}) {
  const id = randomUUID()
  return prisma.user.create({
    data: {
      email: `${role.toLowerCase()}-${id}@test.invalid`,
      phone: `test-${id}`,
      firstName: role === 'MASTER_ADMIN' ? 'Owner' : role === 'SUB_ADMIN' ? 'Staff' : 'Client',
      lastName: 'Example',
      passwordHash: 'test-only-not-a-login-password',
      role,
      ...overrides,
    },
  })
}

export function actAs(user: User) {
  testGlobal.__eventguruTestCookies?.set('eventguru_session', signToken({
    id: user.id,
    email: user.email,
    role: user.role,
    firstName: user.firstName,
    lastName: user.lastName,
    mustChangePassword: user.mustChangePassword,
    isActive: user.isActive,
  }))
}

export function anonymous() {
  testGlobal.__eventguruTestCookies?.clear()
}

export function request(path: string, method = 'GET', body?: unknown) {
  return new NextRequest(`http://eventguru.test${path}`, {
    method,
    ...(body === undefined ? {} : {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  })
}

export function formRequest(path: string, form: FormData, method = 'POST') {
  return new NextRequest(`http://eventguru.test${path}`, { method, body: form })
}

export function routeParams(id: string): { params: Promise<{ id: string }> }
export function routeParams<K extends string>(id: string, key: K): { params: Promise<{ [P in K]: string }> }
export function routeParams(id: string, key = 'id') {
  return { params: Promise.resolve({ [key]: id }) }
}

export function futureDate(daysAhead = 60) {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() + daysAhead)
  return date.toISOString().slice(0, 10)
}

export async function createPackage(basePrice: number | null = 25000) {
  return prisma.eventPackage.create({
    data: {
      name: `Test Package ${randomUUID()}`,
      eventType: 'OTHER',
      basePrice,
      baseGuestCount: 50,
      inclusions: JSON.stringify(['Styling', 'Coordination']),
    },
  })
}

export async function createBooking(clientId: string, overrides: Partial<Prisma.BookingUncheckedCreateInput> = {}) {
  return prisma.booking.create({
    data: {
      clientId,
      type: 'CUSTOM',
      eventType: 'Birthday',
      eventDate: futureDate(),
      venue: 'Test Venue',
      expectedGuestCount: 50,
      status: 'PENDING',
      statusTimeline: '{}',
      cancellationAgreed: true,
      ...overrides,
    },
  })
}

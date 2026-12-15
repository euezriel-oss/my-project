import { prisma } from '../lib/prisma'
import { VENUE_SEED } from '../lib/venue-seed'

// Idempotent: upserts the owner-must-verify Bacolod seed venues and leaves
// every other table (and any owner-added venues) untouched.
async function main() {
  for (const venue of VENUE_SEED) {
    await prisma.venue.upsert({
      where: { name_type: { name: venue.name, type: venue.type } },
      update: { isActive: true },
      create: { name: venue.name, type: venue.type, isActive: true },
    })
  }
  const count = await prisma.venue.count()
  console.log(`Seeded ${VENUE_SEED.length} venues (owner must verify). Venue table now holds ${count}.`)
}

main().finally(() => prisma.$disconnect())

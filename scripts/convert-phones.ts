/**
 * One-time conversion of legacy phone values to E.164.
 * Run with: npx tsx scripts/convert-phones.ts
 * Safe to re-run: already-converted numbers are untouched and equivalent
 * duplicates are reported, never overwritten.
 */
import { convertLegacyPhones } from '@/lib/convert-phones'
import { prisma } from '@/lib/prisma'

async function main() {
  const result = await convertLegacyPhones()
  console.log(`Converted: ${result.converted}`)
  console.log(`Skipped (unparseable, left unchanged): ${result.skipped}`)
  if (result.duplicates.length > 0) {
    console.log(`Duplicates needing manual review (left unchanged): ${result.duplicates.length}`)
    for (const id of result.duplicates) console.log(`  user id: ${id}`)
  }
}

main()
  .catch((error) => {
    console.error('Phone conversion failed:', error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())

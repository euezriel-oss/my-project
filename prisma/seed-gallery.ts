import { PrismaClient } from '@prisma/client'
import { galleryImages } from '../lib/gallery'

const prisma = new PrismaClient()

async function seedGallery() {
  console.log('🌱 Seeding gallery images...')

  for (let i = 0; i < galleryImages.length; i++) {
    const img = galleryImages[i]
    await prisma.galleryImage.upsert({
      where: { file: img.file },
      create: {
        file: img.file,
        title: img.title,
        category: img.category,
        description: null,
        alt: img.alt,
        orientation: img.orientation,
        sortOrder: i,
        isVisible: true,
      },
      update: {},
    })
  }

  const count = await prisma.galleryImage.count()
  console.log(`✅ Gallery seeded: ${count} images`)
}

seedGallery()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

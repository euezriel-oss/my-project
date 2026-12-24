'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { EditorialImage } from '@/components/EditorialImage'
import { Sparkles, ChevronLeft, ChevronRight, X, Expand } from 'lucide-react'
import { galleryImages as staticGalleryImages, categories as staticCategories, galleryImageSrc, type GalleryImage } from '@/lib/gallery'

export function GalleryBrowser() {
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [lightboxOpen, setLightboxOpen] = useState<GalleryImage | null>(null)
  const [lightboxIndex, setLightboxIndex] = useState(0)
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>(staticGalleryImages)
  const [categories, setCategories] = useState<string[]>(staticCategories)

  // Fetch gallery images from DB, fallback to static data
  useEffect(() => {
    fetch('/api/gallery')
      .then(res => res.json())
      .then(data => {
        // The database is the source of truth once it answers: an empty list
        // means the owner hid or deleted everything, not "show static photos".
        if (Array.isArray(data.images)) {
          const dbImages: GalleryImage[] = data.images.map((img: any) => ({
            id: img.id,
            file: img.file,
            title: img.title,
            category: img.category,
            alt: img.alt,
            orientation: img.orientation,
          }))
          setGalleryImages(dbImages)
          const uniqueCategories = ['All', ...Array.from(new Set(dbImages.map(img => img.category)))]
          setCategories(uniqueCategories)
        }
      })
      .catch(err => {
        console.error('Failed to fetch gallery from API, using static data:', err)
      })
  }, [])

  const filteredImages = useMemo(
    () => selectedCategory === 'All' ? galleryImages : galleryImages.filter((img) => img.category === selectedCategory),
    [selectedCategory, galleryImages],
  )

  const openLightbox = useCallback((image: GalleryImage) => {
    const idx = filteredImages.findIndex((img) => img.id === image.id)
    setLightboxIndex(idx >= 0 ? idx : 0)
    setLightboxOpen(image)
  }, [filteredImages])

  const closeLightbox = useCallback(() => {
    setLightboxOpen(null)
  }, [])

  const navigateLightbox = useCallback((direction: 'prev' | 'next') => {
    if (!lightboxOpen) return
    const nextIndex = direction === 'next'
      ? (lightboxIndex + 1) % filteredImages.length
      : (lightboxIndex - 1 + filteredImages.length) % filteredImages.length
    setLightboxIndex(nextIndex)
    setLightboxOpen(filteredImages[nextIndex])
  }, [lightboxOpen, lightboxIndex, filteredImages])

  const dialogRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const restoreFocusRef = useRef<HTMLElement | null>(null)
  const touchStartX = useRef<number | null>(null)

  const SWIPE_THRESHOLD = 50
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.changedTouches[0]?.clientX ?? null
  }, [])
  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    if (touchStartX.current === null) return
    const deltaX = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current
    touchStartX.current = null
    if (Math.abs(deltaX) < SWIPE_THRESHOLD) return
    navigateLightbox(deltaX < 0 ? 'next' : 'prev')
  }, [navigateLightbox])

  useEffect(() => {
    if (!lightboxOpen) return

    restoreFocusRef.current = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeLightbox()
      } else if (e.key === 'ArrowLeft') {
        navigateLightbox('prev')
      } else if (e.key === 'ArrowRight') {
        navigateLightbox('next')
      } else if (e.key === 'Tab') {
        const dialog = dialogRef.current
        if (!dialog) return
        const focusable = Array.from(
          dialog.querySelectorAll<HTMLElement>('button, [href], input, [tabindex]:not([tabindex="-1"])'),
        ).filter((el) => el.offsetParent !== null)
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
      restoreFocusRef.current?.focus()
    }
  }, [lightboxOpen, closeLightbox, navigateLightbox])

  return (
    <>
      {/* Category filter */}
      <section className="sticky top-20 z-10 border-b border-[#D9D0C4] bg-[#F7F3EC] px-4 py-8 sm:px-6 lg:px-8" aria-label="Gallery categories">
        <div className="mx-auto max-w-7xl">
          <div className="-mx-4 flex flex-wrap items-center justify-center gap-2 overflow-x-auto px-4 pb-4">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={selectedCategory === category}
                className={`min-h-11 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 ${
                  selectedCategory === category
                    ? 'bg-[#F0E6DA] text-[#7A4A2C]'
                    : 'text-[#4A443C] hover:bg-[#F0E6DA] hover:text-[#7A4A2C]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery grid */}
      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20" aria-live="polite">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4">
            {filteredImages.map((image) => (
              <button
                type="button"
                key={image.id}
                aria-label={`View ${image.title}`}
                className="group relative aspect-[3/4] cursor-pointer overflow-hidden rounded-2xl border border-[#D9D0C4] bg-[#F7F3EC] transition-all duration-200 var(--ease-out-strong) hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A4A2C] focus-visible:ring-offset-2"
                onClick={() => openLightbox(image)}
              >
                <EditorialImage
                  src={galleryImageSrc(image.file)}
                  alt={image.alt}
                  fill
                  className={`object-cover transition-transform duration-500 var(--ease-out-strong) group-hover:scale-103 ${image.orientation === 'portrait' ? 'object-top' : ''}`}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                />

                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#2A2622]/80 via-[#2A2622]/40 to-transparent p-4 opacity-0 transition-opacity duration-300 var(--ease-out-strong) group-hover:opacity-100 group-focus-visible:opacity-100">
                  <div className="translate-y-2 transform transition-transform duration-300 var(--ease-out-strong) group-hover:translate-y-0 group-focus-visible:translate-y-0">
                    <span className="mb-2 inline-block rounded-full bg-[#7A4A2C] px-3 py-1 text-xs font-semibold text-white">
                      {image.category}
                    </span>
                    <h3 className="mb-1 text-lg font-bold text-[#F7F3EC]">{image.title}</h3>
                  </div>
                </div>

                <div className="absolute right-3 top-3 flex h-10 w-10 translate-y-2 items-center justify-center rounded-full bg-[#F7F3EC]/90 backdrop-blur-sm transition-all duration-300 var(--ease-out-strong) group-hover:translate-y-0 group-hover:opacity-100 opacity-0">
                  <Expand className="h-5 w-5 text-[#2A2622]" />
                </div>
              </button>
            ))}

            {filteredImages.length === 0 && (
              <div className="py-24 text-center">
                <Sparkles className="mx-auto mb-4 h-12 w-12 text-[#7A4A2C]/30" />
                <p className="text-[#4A443C]">No images found in this category</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Lightbox modal */}
      {lightboxOpen && (
        <div
          ref={dialogRef}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2622]/95 p-4"
          onClick={closeLightbox}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
        >
          <button
            ref={closeButtonRef}
            type="button"
            onClick={(e) => { e.stopPropagation(); closeLightbox() }}
            className="absolute right-4 top-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-[#FFFFFF]/10 text-[#FFFFFF] transition-colors duration-200 var(--ease-out-strong) hover:bg-[#FFFFFF]/20"
            aria-label="Close lightbox"
          >
            <X className="h-6 w-6" />
          </button>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); navigateLightbox('prev') }}
            className="absolute left-4 z-10 hidden h-12 w-12 items-center justify-center rounded-full bg-[#FFFFFF]/10 text-[#FFFFFF] transition-colors duration-200 var(--ease-out-strong) hover:bg-[#FFFFFF]/20 sm:flex"
            aria-label="Previous image"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); navigateLightbox('next') }}
            className="absolute right-4 z-10 hidden h-12 w-12 items-center justify-center rounded-full bg-[#FFFFFF]/10 text-[#FFFFFF] transition-colors duration-200 var(--ease-out-strong) hover:bg-[#FFFFFF]/20 sm:flex"
            aria-label="Next image"
          >
            <ChevronRight className="h-6 w-6" />
          </button>

          <div className="w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <div className="relative h-[65vh] w-full sm:h-[70vh]">
              <EditorialImage
                src={galleryImageSrc(lightboxOpen.file)}
                alt={lightboxOpen.alt}
                fill
                className="rounded-lg object-contain"
                sizes="90vw"
              />
            </div>
            <div className="mt-4 text-center text-[#F7F3EC]">
              <span className="mb-2 inline-block rounded-full bg-[#7A4A2C] px-3 py-1 text-xs font-semibold text-white">
                {lightboxOpen.category}
              </span>
              <h3 className="mb-1 text-xl font-bold text-[#F7F3EC]">{lightboxOpen.title}</h3>
              <p className="text-[#A29E98]">{lightboxOpen.alt}</p>
            </div>
          </div>

          <div className="fixed bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-4 sm:hidden">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); navigateLightbox('prev') }}
              aria-label="Previous image"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFFFFF]/10 text-[#FFFFFF] hover:bg-[#FFFFFF]/20"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); navigateLightbox('next') }}
              aria-label="Next image"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFFFFF]/10 text-[#FFFFFF] hover:bg-[#FFFFFF]/20"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}

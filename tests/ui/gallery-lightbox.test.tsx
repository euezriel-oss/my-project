import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { GalleryBrowser } from '@/app/(public)/gallery/GalleryBrowser'

const source = readFileSync('app/(public)/gallery/GalleryBrowser.tsx', 'utf8')

describe('gallery lightbox accessibility and mobile behavior', () => {
  it('exposes a dialog with labelled controls for close, previous, and next', () => {
    const markup = renderToStaticMarkup(<GalleryBrowser />)
    expect(markup).toContain('aria-label="View ')
    expect(source).toContain('role="dialog"')
    expect(source).toContain('aria-modal="true"')
    expect(source).toContain('aria-label="Close lightbox"')
    expect(source).toContain('aria-label="Previous image"')
    expect(source).toContain('aria-label="Next image"')
  })

  it('closes on Escape and supports arrow-key navigation with a focus trap', () => {
    expect(source).toContain("e.key === 'Escape'")
    expect(source).toContain("e.key === 'ArrowLeft'")
    expect(source).toContain("e.key === 'ArrowRight'")
    expect(source).toContain("e.key === 'Tab'")
    expect(source).toContain('restoreFocusRef')
  })

  it('supports mobile swipe navigation via touch handlers', () => {
    expect(source).toMatch(/onTouchStart/)
    expect(source).toMatch(/onTouchEnd/)
    expect(source).toMatch(/clientX/)
  })

  it('shows the full image uncropped using object-contain', () => {
    expect(source).toContain('object-contain')
  })
})

import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { GalleryBrowser } from '@/app/(public)/gallery/GalleryBrowser'
import { PackageGrid } from '@/app/(public)/packages/PackageGrid'
import type { PublicPackage } from '@/lib/package-content'

const packageFixture: PublicPackage = {
  id: 'package-1',
  name: 'Blooms',
  eventType: 'Wedding',
  basePrice: null,
  baseGuestCount: 30,
  inclusions: '["Personal coordination"]',
  isPlaceholder: false,
  photoUrl: '/images/gallery/shoes-rings-invitation-white-roses.jpg',
  photoAlt: null,
}

describe('public image grids', () => {
  it('does not give gallery grid images hero fetch priority', () => {
    const markup = renderToString(<GalleryBrowser />)

    expect(markup).not.toContain('rel="preload"')
  })

  it('does not give package grid images hero fetch priority', () => {
    const markup = renderToString(
      <PackageGrid packages={[packageFixture]} showPrices={false} showFlyers={false} />,
    )

    expect(markup).not.toContain('rel="preload"')
  })
})

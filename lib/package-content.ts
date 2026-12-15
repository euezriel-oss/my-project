export interface PublicPackage {
  id: string
  name: string
  eventType: string
  basePrice: number | null
  baseGuestCount: number
  inclusions: string
  isPlaceholder: boolean
  photoUrl: string | null
  photoAlt: string | null
}

export const packageCoverPhotos: Record<string, string> = {
  Blooms: '/images/gallery/shoes-rings-invitation-white-roses.jpg',
  Sparkle: '/images/gallery/long-banquet-table-tall-florals-candelabra.jpg',
  Radiance: '/images/gallery/couple-on-floral-stage-light-beams.jpg',
  Brilliance: '/images/gallery/white-floral-arch-red-carpet-aisle.jpg',
}

export const packageFlyerUrls: Record<string, string> = {
  Blooms: '/api/files/flyers/blooms',
  Sparkle: '/api/files/flyers/sparkle',
  Radiance: '/api/files/flyers/radiance',
  Brilliance: '/api/files/flyers/brilliance',
}

export function packageInclusions(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value || '[]')
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

export function packageDescription(name: string): string {
  switch (name.toLowerCase()) {
    case 'blooms':
      return 'Simple, intimate civil wedding ceremonies with elegant essentials for a meaningful commitment.'
    case 'sparkle':
      return 'Charming church ceremonies with refined floral accents and personal coordination.'
    case 'radiance':
      return 'Full church and reception styling with elevated photo, video, and floral production.'
    case 'brilliance':
      return 'Comprehensive church and grand reception styling for an expansive celebration.'
    default:
      return 'Customized event coordination and styling shaped around your celebration.'
  }
}

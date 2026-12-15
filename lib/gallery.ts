/**
 * Gallery image data — sourced from real event photos in ./pictures.
 * All images are optimized copies in public/images/gallery/.
 * Categories: All, Weddings, Reception & Tables, Details, Backdrops & Arches, Celebrations & Events, Catering
 */

export interface GalleryImage {
  id: string
  file: string
  title: string
  category: string
  alt: string
  orientation: 'landscape' | 'portrait'
}

/**
 * Seeded photos live in public/images/gallery; owner uploads are generated
 * filenames (gallery-<timestamp>-<hash>) served by the API route. That keeps
 * uploaded images working under `next start`, where public/ is built once.
 */
export function galleryImageSrc(file: string): string {
  return file.startsWith('gallery-') ? `/api/files/gallery/${file}` : `/images/gallery/${file}`
}

export const galleryImages: GalleryImage[] = [
  {
    id: '541623840',
    file: 'shoes-rings-invitation-white-roses.jpg',
    title: 'Wedding Shoes, Rings & Invitation on White Roses',
    category: 'Details',
    alt: 'White wedding shoes, rings, and invitation card resting on white roses',
    orientation: 'landscape',
  },
  {
    id: '678541606',
    file: 'stage-100-number-portrait-backdrop.jpg',
    title: 'Centennial Celebration Stage',
    category: 'Celebrations & Events',
    alt: 'Stage with a large "100" number and portrait backdrop under red and blue lighting',
    orientation: 'landscape',
  },
  {
    id: '679467929',
    file: 'buffet-chafing-dishes-catering-staff.jpg',
    title: 'Buffet Service with Catering Staff',
    category: 'Catering',
    alt: 'Buffet chafing dishes with catering staff serving',
    orientation: 'landscape',
  },
  {
    id: '722163551',
    file: 'long-banquet-table-tall-florals-candelabra.jpg',
    title: 'Long Banquet Table with Tall Florals and Candelabra',
    category: 'Reception & Tables',
    alt: 'Long banquet table with tall floral centerpieces and crystal candelabra in bright light',
    orientation: 'landscape',
  },
  {
    id: '722182740',
    file: 'long-banquet-table-tall-florals-portrait.jpg',
    title: 'Long Banquet Table with Tall Florals (Portrait)',
    category: 'Reception & Tables',
    alt: 'Long banquet table with tall floral centerpieces, portrait orientation',
    orientation: 'portrait',
  },
  {
    id: '724109826',
    file: 'dark-venue-draped-white-fabric-ceiling.jpg',
    title: 'Draped White Fabric Ceiling in Dark Venue',
    category: 'Styling',
    alt: 'Dark event venue with draped white fabric ceiling',
    orientation: 'landscape',
  },
  {
    id: '724129625',
    file: 'couple-under-draped-fabric-ceiling.jpg',
    title: 'Couple Under Draped Fabric Ceiling',
    category: 'Weddings',
    alt: 'Couple standing under draped white fabric ceiling',
    orientation: 'landscape',
  },
  {
    id: '724153029',
    file: 'couple-on-floral-stage-light-beams.jpg',
    title: 'Couple on Floral Stage with Light Beams',
    category: 'Weddings',
    alt: 'Couple on a floral stage with dramatic light beams',
    orientation: 'landscape',
  },
  {
    id: '724175175',
    file: 'couple-kissing-backlit-silhouette.jpg',
    title: 'Couple Kissing in Backlit Silhouette',
    category: 'Special Moments',
    alt: 'Couple kissing in a backlit silhouette',
    orientation: 'landscape',
  },
  {
    id: '724293431',
    file: 'couple-embracing-outdoors-daylight-flowers.jpg',
    title: 'Couple Embracing Outdoors in Daylight',
    category: 'Special Moments',
    alt: 'Couple embracing outdoors in daylight surrounded by flowers',
    orientation: 'landscape',
  },
  {
    id: '724459979',
    file: 'draped-ceiling-couple-center.jpg',
    title: 'Couple Under Draped Ceiling',
    category: 'Weddings',
    alt: 'Draped ceiling with couple in the center',
    orientation: 'landscape',
  },
  {
    id: '724811942',
    file: 'long-table-flower-centerpieces-dim.jpg',
    title: 'Long Table with Flower Centerpieces (Dim Lighting)',
    category: 'Reception & Tables',
    alt: 'Long table with flower centerpieces in dim lighting',
    orientation: 'landscape',
  },
  {
    id: '731158496',
    file: 'display-booth-floral-arch-mall.jpg',
    title: 'Floral Arch Display Booth in Mall',
    category: 'Celebrations & Events',
    alt: 'Display booth with floral arch and table inside a mall',
    orientation: 'landscape',
  },
  {
    id: '767101611',
    file: 'shoes-invitation-set-wood.jpg',
    title: 'Wedding Shoes and Invitation on Wood',
    category: 'Details',
    alt: 'Wedding shoes and invitation set on a wooden surface',
    orientation: 'landscape',
  },
  {
    id: '767300912',
    file: 'her-vow-card-with-rings.jpg',
    title: '"Her Vow" Card with Rings',
    category: 'Details',
    alt: '"Her Vow" card with wedding rings',
    orientation: 'portrait',
  },
  {
    id: '814695819',
    file: 'red-black-styled-table-perfume-candles.jpg',
    title: 'Red and Black Styled Table with Perfume and Candles',
    category: 'Details',
    alt: 'Red and black styled table with perfume bottles and candles',
    orientation: 'portrait',
  },
  {
    id: '815469355',
    file: 'white-backdrop-script-names-flowers.jpg',
    title: 'White Backdrop with Script Names and Flowers',
    category: 'Backdrops & Arches',
    alt: 'White backdrop with script names and flowers',
    orientation: 'portrait',
  },
  {
    id: '816394345',
    file: 'white-floral-arch-red-carpet-aisle.jpg',
    title: 'White Floral Arch with Red Carpet Aisle',
    category: 'Ceremony',
    alt: 'White floral arch with red carpet aisle',
    orientation: 'portrait',
  },
  {
    id: '877055499',
    file: 'ballroom-purple-blue-lighting-led-screen.jpg',
    title: 'Ballroom with Purple/Blue Lighting and LED Screen',
    category: 'Celebrations & Events',
    alt: 'Ballroom with purple and blue lighting, LED screen, and round tables',
    orientation: 'landscape',
  },
]

export const categories = [
  'All',
  'Weddings',
  'Reception & Tables',
  'Details',
  'Backdrops & Arches',
  'Celebrations & Events',
  'Catering',
  'Ceremony',
  'Styling',
  'Special Moments',
]

export function getGalleryImages(category?: string): GalleryImage[] {
  if (!category || category === 'All') return galleryImages
  return galleryImages.filter((img) => img.category === category)
}
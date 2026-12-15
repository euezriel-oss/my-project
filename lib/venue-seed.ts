import type { VENUE_TYPES } from './event-options'

export type VenueSeedEntry = { name: string; type: (typeof VENUE_TYPES)[number] }

// OWNER MUST VERIFY: only long-established, well-known Bacolod City venues the
// team is confident exist. No invented venues, no invented street addresses.
// Types with no confident entries (Resort, Garden or outdoor, Private home,
// Other) are intentionally empty; clients can still type a custom venue.
export const VENUE_SEED: VenueSeedEntry[] = [
  { name: 'San Sebastian Cathedral', type: 'Church' },
  { name: 'Our Mother of Perpetual Help Parish (Redemptorist Church)', type: 'Church' },
  { name: "L'Fisher Hotel", type: 'Hotel' },
  { name: 'Seda Capitol Central', type: 'Hotel' },
  { name: 'Sugarland Hotel', type: 'Hotel' },
  { name: 'Go Hotels Bacolod', type: 'Hotel' },
  { name: "L'Fisher Chalet", type: 'Function hall or events place' },
  { name: 'SMX Convention Center Bacolod', type: 'Function hall or events place' },
  { name: '21 Restaurant', type: 'Restaurant' },
  { name: "Aboy's Restaurant", type: 'Restaurant' },
  { name: "Bob's Restaurant", type: 'Restaurant' },
]

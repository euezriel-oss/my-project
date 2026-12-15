// Landing autoplay motion preference: a single Pause/Play choice persisted in
// localStorage, defaulting to paused when the visitor prefers reduced motion.
// Every accessor tolerates SSR and browsers that block storage or media queries.

export const MOTION_STORAGE_KEY = 'eg-landing-motion-paused'
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export function reducedMotionMediaQuery(): MediaQueryList | null {
  try {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null
    return window.matchMedia(REDUCED_MOTION_QUERY)
  } catch {
    return null
  }
}

export function prefersReducedMotion(): boolean {
  return reducedMotionMediaQuery()?.matches ?? false
}

export function readStoredMotionPaused(): boolean | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    const value = window.localStorage.getItem(MOTION_STORAGE_KEY)
    if (value === 'true') return true
    if (value === 'false') return false
    return null
  } catch {
    return null
  }
}

export function writeStoredMotionPaused(paused: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    window.localStorage.setItem(MOTION_STORAGE_KEY, String(paused))
  } catch {
    // Storage unavailable (private mode, disabled site data): keep the choice in memory only.
  }
}

export function initialMotionPaused(): boolean {
  return readStoredMotionPaused() ?? prefersReducedMotion()
}

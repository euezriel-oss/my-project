import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HeroSection } from '@/app/(public)/HeroSection'

function source(file: string) {
  return readFileSync(resolve(process.cwd(), file), 'utf8')
}

type BrowserStub = {
  stored?: string | null
  reduced?: boolean
  storageThrows?: boolean
}

// Minimal browser stand-in for the node test environment: matchMedia answers
// the reduced-motion query, localStorage answers with the stored choice.
function stubBrowser({ stored = null, reduced = false, storageThrows = false }: BrowserStub = {}) {
  const getItem = vi.fn(() => stored)
  const setItem = vi.fn()
  const matchMedia = vi.fn(() => ({ matches: reduced }))
  const windowStub: Record<string, unknown> = { matchMedia }
  if (storageThrows) {
    Object.defineProperty(windowStub, 'localStorage', {
      get() {
        throw new Error('Storage disabled')
      },
    })
  } else {
    windowStub.localStorage = { getItem, setItem }
  }
  vi.stubGlobal('window', windowStub)
  return { getItem, setItem, matchMedia }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('landing motion toggle', () => {
  it('renders a native button with a pressed state and a clear pause label', () => {
    const markup = renderToStaticMarkup(<HeroSection />)

    expect(markup).toContain('<button')
    expect(markup).toContain('class="eg-motion-toggle"')
    expect(markup).toContain('aria-pressed="false"')
    expect(markup).toContain('aria-label="Pause background animation"')
  })

  it('wires reduced-motion defaults, persisted choices, and media-change listening', () => {
    const hero = source('app/(public)/HeroSection.tsx')

    expect(hero).toContain('initialMotionPaused')
    expect(hero).toContain('writeStoredMotionPaused')
    expect(hero).toContain("addEventListener('change'")
    expect(hero).toContain('removeEventListener')
  })

  it('pauses both hero autoplay animations through the paused class', () => {
    const styles = source('app/globals.css')

    const pausedRule = styles.slice(styles.indexOf('.eg-hero--paused'))
    expect(pausedRule).toContain('.eg-glow')
    expect(pausedRule).toContain('.eg-hero-photo-img')
    expect(pausedRule).toContain('animation-play-state: paused')
  })

  it('keeps bottom gallery motion hover-driven rather than autoplay', () => {
    const styles = source('app/globals.css')

    expect(styles).not.toMatch(/\.eg-gallery-tile[^{]*\{[^}]*animation:/)
  })
})

describe('motion preference helpers', () => {
  it('defaults to paused under reduced motion when no choice is stored', async () => {
    stubBrowser({ reduced: true, stored: null })

    const { initialMotionPaused } = await import('@/lib/motion-preference')

    expect(initialMotionPaused()).toBe(true)
  })

  it('plays by default when motion is not reduced and nothing is stored', async () => {
    stubBrowser({ reduced: false, stored: null })

    const { initialMotionPaused } = await import('@/lib/motion-preference')

    expect(initialMotionPaused()).toBe(false)
  })

  it('honours a stored explicit choice over the media default', async () => {
    stubBrowser({ reduced: true, stored: 'false' })
    const { initialMotionPaused } = await import('@/lib/motion-preference')
    expect(initialMotionPaused()).toBe(false)

    stubBrowser({ reduced: false, stored: 'true' })
    expect(initialMotionPaused()).toBe(true)
  })

  it('persists the pause choice under a stable storage key', async () => {
    const { setItem } = stubBrowser()

    const { MOTION_STORAGE_KEY, writeStoredMotionPaused } = await import('@/lib/motion-preference')

    writeStoredMotionPaused(true)
    writeStoredMotionPaused(false)
    expect(setItem).toHaveBeenNthCalledWith(1, MOTION_STORAGE_KEY, 'true')
    expect(setItem).toHaveBeenNthCalledWith(2, MOTION_STORAGE_KEY, 'false')
    expect(MOTION_STORAGE_KEY).toContain('motion')
  })

  it('falls back safely when storage is unavailable', async () => {
    stubBrowser({ reduced: true, storageThrows: true })

    const { initialMotionPaused, readStoredMotionPaused, writeStoredMotionPaused } = await import(
      '@/lib/motion-preference',
    )

    expect(readStoredMotionPaused()).toBeNull()
    expect(() => writeStoredMotionPaused(false)).not.toThrow()
    expect(initialMotionPaused()).toBe(true)
  })
})

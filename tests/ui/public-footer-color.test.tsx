import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Footer } from '@/components/Footer'

function source(file: string) {
  return readFileSync(resolve(process.cwd(), file), 'utf8')
}

describe('public footer', () => {
  it('keeps one link group, one contact line, and one copyright notice', () => {
    const markup = renderToStaticMarkup(<Footer />)

    expect(markup.match(/<nav\b/g)).toHaveLength(1)
    expect(markup).toContain('aria-label="Footer navigation"')
    expect(markup.match(/<address\b/g)).toHaveLength(1)
    expect(markup.match(/©/g)).toHaveLength(1)
    expect(markup).toContain('href="tel:09771862707"')
  })

  it('omits the personal address, email, Facebook label, and repeated feature card', () => {
    const markup = renderToStaticMarkup(<Footer />)

    expect(markup).not.toContain('Brgy.')
    expect(markup).not.toContain('mailto:')
    expect(markup).not.toContain('Facebook')
    expect(markup).not.toContain('The Personal Touch')
  })
})

describe('public decorative color', () => {
  it('keeps the original tricolor rule in the header only', () => {
    const navbar = source('components/Navbar.tsx')
    const styles = source('app/globals.css')

    expect(navbar.match(/className="eg-tricolor-rule"/g)).toHaveLength(1)
    for (const file of ['app/(public)/page.tsx', 'components/Footer.tsx']) {
      expect(source(file), file).not.toContain('eg-tricolor-rule')
    }
    const rule = styles.match(/\.eg-tricolor-rule\s*\{([\s\S]*?)\}/)?.[1]
    expect(rule).toContain('height: 4px;')
    expect(rule).toContain('background: linear-gradient(90deg, var(--eg-cyan) 0 33.333%, var(--eg-red) 33.333% 66.666%, var(--eg-green) 66.666% 100%);')
  })

  it('uses one calm accent for hero glows and service cards', () => {
    const hero = source('app/(public)/HeroSection.tsx')
    const styles = source('app/globals.css')

    expect(hero).not.toContain('eg-glow--red')
    expect(hero).not.toContain('eg-glow--green')
    expect(styles).not.toMatch(/\.eg-glow--(?:red|green)\b/)
    expect(styles).not.toContain('background: var(--eg-red-tint)')
    expect(styles).not.toContain('background: var(--eg-green-tint)')
  })
})

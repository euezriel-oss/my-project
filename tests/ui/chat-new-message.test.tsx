import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

// Source assertions guard the C5 contract; the real-browser pass separately
// clicks both buttons and checks the focused composer.
const panel = readFileSync('components/ChatPanel.tsx', 'utf8')

describe('C5 start a chat from the chat page', () => {
  it('offers a New message to Mr. E button that opens the inquiry thread', () => {
    expect(panel).toContain('New message to Mr. E')
    expect(panel).toMatch(/openInquiry[\s\S]*?fetch\('\/api\/chat'[\s\S]*?method: 'POST'/)
  })

  it('offers the same button in the empty conversation list', () => {
    const emptyState = panel.match(/threads\.length === 0[\s\S]{0,1200}/)?.[0] || ''
    expect(emptyState).toContain('New message to Mr. E')
  })

  it('focuses the message box after the inquiry opens', () => {
    expect(panel).toMatch(/inputRef\s*=\s*useRef<HTMLInputElement>/)
    expect(panel).toMatch(/inputRef\.current\?\.focus\(\)/)
    expect(panel).toMatch(/<input[^>]*ref=\{inputRef\}/)
  })

  it('lets the owner start an inquiry with a chosen client', () => {
    expect(panel).toContain('New inquiry')
    expect(panel).toContain('/api/owner/clients')
    expect(panel).toMatch(/openInquiry\([^)]*client/)
  })
})

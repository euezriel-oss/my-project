import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

// Source assertions guard the C4 contract; real-browser interaction tests
// separately exercise both reply directions and scrolling to the original.
const panel = readFileSync('components/ChatPanel.tsx', 'utf8')
const api = readFileSync('app/api/chat/[id]/route.ts', 'utf8')

describe('C4 chat reply quotes', () => {
  it('loads the quoted sender instead of only the quoted words', () => {
    expect(panel).toMatch(/replyTo\?:[\s\S]*?sender:\s*{[^}]*firstName[^}]*lastName[^}]*role/)
    expect(api).toMatch(/replyTo:\s*{\s*select:\s*{[\s\S]*?sender:\s*{\s*select:\s*{[^}]*firstName[^}]*lastName[^}]*role/)
  })

  it('labels quotes as Replying to Mr. E, the client name, or You', () => {
    expect(panel).toContain('Replying to ')
    expect(panel).toContain('Mr. E')
    expect(panel).toMatch(/['"]You['"]/)
  })

  it('makes the quote a control that scrolls to a stable original-message target', () => {
    expect(panel).toMatch(/message\.replyTo\s*&&\s*<button[^>]*onClick=\{\(\) => scrollToMessage\(message\.replyTo!\.id\)\}/)
    expect(panel).toMatch(/original\?\.scrollIntoView\(\{ block: 'center' \}\)/)
    expect(panel).toContain('chat-message-${message.id}')
  })

  it('uses quote backgrounds distinct from their surrounding bubbles', () => {
    expect(panel).toMatch(/message\.replyTo[\s\S]*?bg-white\/20/)
    expect(panel).toMatch(/message\.replyTo[\s\S]*?bg-white['"\s]/)
  })
})

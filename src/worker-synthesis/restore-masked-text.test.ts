import { describe, expect, it } from 'vitest'
import { restoreMaskedText } from './restore-masked-text.ts'

const PAGE = `sources:
  - https://medium.com/@a/vs-code-extensions-in-2026-a0d461
  - https://medium.com/@b/claude-code-in-2025-b1

The code path raises the length by 2048 when every token is accepted.
`

describe('restoreMaskedText', () => {
  it('leaves text without a mark alone', () => {
    expect(restoreMaskedText('plain', PAGE, '')).toBe('plain')
  })

  it('restores every mark from the committed page', () => {
    const masked = PAGE.replaceAll(/20\d\d/gu, '[REDACTED]')
    expect(restoreMaskedText(masked, PAGE, '')).toBe(PAGE)
  })

  it('matches across reflowed lines', () => {
    expect(
      restoreMaskedText(
        'The code path raises the\nlength by [REDACTED] when every\ntoken',
        PAGE,
        '',
      ),
    ).toBe('The code path raises the\nlength by 2048 when every\ntoken')
  })

  it('restores a year from the clip, by one side when the rest is reworded', () => {
    expect(
      restoreMaskedText(
        'Lee calls it Claude Code in [REDACTED], a guide',
        PAGE,
        'My setup of Claude Code in 2026 is simple',
      ),
    ).toBe('Lee calls it Claude Code in 2026, a guide')
  })

  it('never restores a code or a key from the clip', () => {
    const clip = 'Your verification code is 483920 today, thanks'
    expect(
      restoreMaskedText(
        'verification code is [REDACTED] today, thanks',
        '',
        clip,
      ),
    ).toBeNull()
  })

  it('refuses when the original is ambiguous', () => {
    expect(
      restoreMaskedText(
        'Claude Code in [REDACTED]!',
        '',
        'Claude Code in 2025. Claude Code in 2026.',
      ),
    ).toBeNull()
  })

  it('keeps a mark the committed page already has', () => {
    const page = 'an older note on Claude Code in [REDACTED] and its successors'
    expect(restoreMaskedText(page, page, '')).toBe(page)
  })
})

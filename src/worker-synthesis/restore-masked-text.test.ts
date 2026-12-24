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

  it('prefers the exact sentence in the clip over a common phrase on the page', () => {
    expect(
      restoreMaskedText(
        'The second tool was released in [REDACTED] with a new licence.',
        'The first tool was released in 2024 by a lab.',
        'The second tool was released in 2026 with a new licence.',
      ),
    ).toBe('The second tool was released in 2026 with a new licence.')
  })

  it('refuses when page and clip match equally well with different years', () => {
    expect(
      restoreMaskedText(
        'The second tool was released in [REDACTED] with a new licence.',
        'The second tool was released in 2024 with a new licence.',
        'The second tool was released in 2026 with a new licence.',
      ),
    ).toBeNull()
  })

  it('refuses a one-sided match when another text matches the other side', () => {
    expect(
      restoreMaskedText(
        'the editor was released in [REDACTED] under an open licence',
        'the plugin was released in 2024 by a lab',
        'version two came out in 2026 under an open licence',
      ),
    ).toBeNull()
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

  it('keeps a mark the clip itself has in the same sentence', () => {
    const clip = 'The tool prints [REDACTED] in place of every key it finds.'
    expect(restoreMaskedText(clip, '', clip)).toBe(clip)
  })

  it('refuses a mark the clip only has next to other words', () => {
    expect(
      restoreMaskedText(
        'The tool prints [REDACTED] and then exits with an error',
        '',
        'The tool prints [REDACTED] in place of every key it finds.',
      ),
    ).toBeNull()
  })
})

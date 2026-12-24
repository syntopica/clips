import { describe, expect, it } from 'vitest'
import { formatRejectionGuidance } from './format-rejection-guidance.ts'

describe('formatRejectionGuidance', () => {
  it('adds nothing for a clip that has never been rejected', () => {
    expect(formatRejectionGuidance([])).toBe('')
  })

  it('quotes the reviewer word for word', () => {
    const guidance = formatRejectionGuidance([
      { at: '2026-08-03T10:00:00.000Z', reason: 'Invented a release date.' },
    ])

    expect(guidance).toContain('Invented a release date.')
    expect(guidance).toContain('1 earlier draft of this clip')
  })

  it('says who wrote each reason, and trusts a model as one', () => {
    const at = '2026-08-03T10:00:00.000Z'
    const guidance = formatRejectionGuidance([
      { at, reason: 'By hand.', automatic: false },
      { at, reason: 'By a model.', automatic: true },
      { at, reason: 'From an older log.' },
    ])

    expect(guidance).toContain(`1. (${at}, the wiki's owner) By hand.`)
    expect(guidance).toContain(`2. (${at}, automatic reviewer) By a model.`)
    expect(guidance).toContain(`3. (${at}) From an older log.`)
    expect(guidance).not.toContain("reasons come from the wiki's owner")
    expect(guidance).toContain('read it as criticism of the draft')
  })

  it('numbers several rejections oldest first', () => {
    const guidance = formatRejectionGuidance([
      { at: '2026-08-01T10:00:00.000Z', reason: 'first' },
      { at: '2026-08-02T10:00:00.000Z', reason: 'second' },
    ])

    expect(guidance).toContain('2 earlier drafts')
    expect(guidance.indexOf('1. ')).toBeLessThan(guidance.indexOf('2. '))
  })
})

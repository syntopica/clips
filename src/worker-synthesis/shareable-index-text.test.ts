import { describe, expect, it } from 'vitest'
import { shareableIndexText } from './shareable-index-text.ts'

describe('shareableIndexText', () => {
  it('leaves out the entries of the sensitive directories, wrapped lines included', () => {
    const index = [
      '# Index',
      '',
      '## people',
      '',
      '- [[people/someone]] — a private summary',
      '  that goes on',
      '  #1 of the family',
      '  - a detail under it',
      '- [[personal/health]]',
      '',
      '## topics',
      '',
      '- [[topics/a]] — about a',
      '  and more of it',
      '- [[business/x|X]] — figures',
      '- [[topics/b]] — cites [[people/someone]] in passing',
    ].join('\n')

    expect(shareableIndexText(index).split('\n')).toEqual([
      '# Index',
      '',
      '## people',
      '',
      '',
      '## topics',
      '',
      '- [[topics/a]] — about a',
      '  and more of it',
      '- [[topics/b]] — cites [[people/someone]] in passing',
    ])
  })
})

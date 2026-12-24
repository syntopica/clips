import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { gradePage } from './grade-page.ts'
import { sensitiveDirectoryOfFile } from './sensitive-directory-of-file.ts'

describe('the sensitive directory guard of a grading run', () => {
  let brain = ''

  beforeAll(() => {
    brain = temporaryDir('clips-sensitive-')
    mkdirSync(join(brain, 'business'))
    mkdirSync(join(brain, 'topics'))
    writeFileSync(join(brain, 'business', 'a.md'), 'figures')
    symlinkSync(join(brain, 'business'), join(brain, 'topics', 'linked'))
    writeFileSync(
      join(brain, 'topics', 'cites.md'),
      '---\nsources:\n  - business/a.md\n---\n\nBody [S1].\n',
    )
  })

  it.each([
    'business/a.md',
    './business/a.md',
    'topics/../business/a.md',
    'Business/a.md',
    'topics/linked/a.md',
  ])('covers %s', (path) => {
    expect(sensitiveDirectoryOfFile(brain, path)).toBe('business/')
  })

  it('leaves an ordinary page alone', () => {
    expect(sensitiveDirectoryOfFile(brain, 'topics/cites.md')).toBeNull()
  })

  it('refuses a page that cites a sensitive file, before any run', async () => {
    const graded = await gradePage(brain, 'topics/cites.md', [], {
      evidenceCeilingBytes: 1_000_000,
      run: () => {
        throw new Error('the runner must not be reached')
      },
    })

    expect(graded.failure).toContain('refused: it cites business/a.md')
  })
})

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SynthesisInput } from '../synthesis/synthesis-input.ts'
import { git } from '../testing/git.ts'
import { initGitRepo } from '../testing/init-git-repo.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { agyBulkSynthesizer } from './agy-bulk-synthesizer.ts'
import { agyFineSynthesizer } from './agy-fine-synthesizer.ts'
import { synthesizeWithFallback } from './synthesize-with-fallback.ts'

const identity = { model: 'm', promptSha256: '', boundary: 'b' }

describe('synthesizeWithFallback and the worktree', () => {
  let worktree = ''

  const synthesize = async (extra: Partial<SynthesisInput> = {}) =>
    synthesizeWithFallback.synthesize({
      clipDirectory: '/clips/one',
      worktree,
      guidance: '',
      ...extra,
    })

  beforeEach(() => {
    worktree = temporaryDir('clips-fallback-')
    initGitRepo(worktree)
    writeTestFiles(worktree, { 'old.md': 'committed' })
    git(worktree, 'add', '.')
    git(worktree, 'commit', '-qm', 'base')
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    vi.spyOn(agyFineSynthesizer, 'synthesize').mockImplementation(async () => {
      writeFileSync(join(worktree, 'half.md'), 'half a page')
      writeFileSync(join(worktree, 'old.md'), 'half an edit')
      return Promise.resolve({
        pagesTouched: [],
        needsClaude: true,
        skipped: false,
        reason:
          'Error: Individual quota reached. Please upgrade your subscription.',
        identity,
      })
    })
    vi.spyOn(agyBulkSynthesizer, 'synthesize').mockResolvedValue({
      pagesTouched: [],
      needsClaude: false,
      skipped: false,
      reason: 'done',
      identity,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('gives the second model a worktree without the text of the first', async () => {
    await synthesize()

    expect(existsSync(join(worktree, 'half.md'))).toBe(false)
    expect(readFileSync(join(worktree, 'old.md'), 'utf8')).toBe('committed')
  })

  it('keeps the draft a correction starts from', async () => {
    await synthesize({ correction: { author: 'm', pages: ['half.md'] } })

    expect(existsSync(join(worktree, 'half.md'))).toBe(true)
  })
})

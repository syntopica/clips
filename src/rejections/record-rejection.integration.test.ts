import { existsSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Clip } from '../clips/clip.ts'
import { repositoryWithOrigin } from '../commands/ingest-test-repository-with-origin.ts'
import { git } from '../testing/git.ts'
import { installHook } from '../testing/install-hook.ts'
import { recordRejection } from './record-rejection.ts'

describe('recordRejection', () => {
  it('leaves no entry behind when the commit is refused', async () => {
    const { clone } = repositoryWithOrigin('reject', {
      'archive/pending/one/content.md': 'text\n',
    })
    const directory = join(clone, 'archive/pending/one')
    const clip = { directory, metadata: { clip_id: 'one' } } as Clip
    installHook(clone, 'commit-msg', 'echo refused >&2; exit 1')

    await expect(recordRejection(clone, clip, 'first', false)).rejects.toThrow(
      'refused',
    )

    const path = join(directory, 'rejections.json')
    expect(existsSync(path)).toBe(false)
    expect(git(clone, 'status', '--porcelain')).toBe('')

    rmSync(join(clone, '.git/test-hooks/commit-msg'))
    await expect(recordRejection(clone, clip, 'first', false)).resolves.toBe(1)
    const recorded = readFileSync(path, 'utf8')
    installHook(clone, 'commit-msg', 'exit 1')
    await expect(recordRejection(clone, clip, 'second', true)).rejects.toThrow()

    expect(readFileSync(path, 'utf8')).toBe(recorded)
    expect(git(clone, 'status', '--porcelain')).toBe('')
  })
})

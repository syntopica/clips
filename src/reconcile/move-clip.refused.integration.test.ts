import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repositoryWithOrigin } from '../commands/ingest-test-repository-with-origin.ts'
import { git } from '../testing/git.ts'
import { installHook } from '../testing/install-hook.ts'
import type { CitedCandidate } from './cited-candidate.ts'
import { moveCitedClipsProcessed } from './move-cited-clips-processed.ts'
import { moveClip } from './move-clip.ts'

const A = 'clips/pending/2026/07/clip-a'
const B = 'clips/pending/2026/07/clip-b'
const REFUSAL = 'echo "type may not be empty" >&2; exit 1'

/** The archive at `prefix` of a checkout where another session has work staged. */
const sharedCheckout = (prefix: string): { root: string; archive: string } => {
  const { clone: root } = repositoryWithOrigin('move-refused', {
    [join(prefix, A, 'state.json')]: '{"status":"pending"}\n',
    [join(prefix, A, 'index.md')]: '# a\n',
    [join(prefix, B, 'state.json')]: '{"status":"pending"}\n',
    'staged.md': 'staged\n',
  })
  writeFileSync(join(root, 'staged.md'), 'edited by another session\n')
  git(root, 'add', 'staged.md')
  return { root, archive: join(root, prefix) }
}

const moveOne = async (archive: string): Promise<void> =>
  moveClip({
    clipsRepository: archive,
    clipDirectory: join(archive, A),
    sourceBucket: 'pending',
    destinationBucket: 'needs-claude',
    state: '{"status":"needs-claude"}\n',
    subject: 'chore(clips): move',
  })

const candidate = (archive: string, path: string): CitedCandidate =>
  ({
    clip: {
      directory: join(archive, path),
      metadata: { clip_id: '01M097NSDE2AS0S4N9YY2WXHFP' },
    },
    pages: [],
  }) as unknown as CitedCandidate

describe('a clip move whose commit is refused', () => {
  it.each(['', 'archive'])(
    'is undone, and only it is (archive at "%s")',
    async (prefix) => {
      const { root, archive } = sharedCheckout(prefix)
      installHook(root, 'commit-msg', REFUSAL)

      await expect(moveOne(archive)).rejects.toThrow('type may not be empty')

      expect(git(root, 'status', '--short')).toBe('M  staged.md')
    },
  )

  it('is undone when another session has a merge in progress', async () => {
    const { root, archive } = sharedCheckout('')
    git(root, 'commit', '-qm', 'staged')
    git(root, 'switch', '-qc', 'side', 'HEAD~1')
    git(root, 'commit', '-q', '--allow-empty', '-m', 'side')
    git(root, 'switch', '-q', 'main')
    git(root, 'merge', '-q', '--no-ff', '--no-commit', 'side')

    await expect(moveOne(archive)).rejects.toThrow('undone')

    expect(git(root, 'status', '--short')).toBe('')
    expect(git(root, 'rev-parse', 'MERGE_HEAD')).toBe(
      git(root, 'rev-parse', 'side'),
    )
  })

  it('is undone for every clip of a cited reconcile', async () => {
    const { root, archive } = sharedCheckout('')
    installHook(root, 'commit-msg', REFUSAL)

    await expect(
      moveCitedClipsProcessed(
        archive,
        [candidate(archive, A), candidate(archive, B)],
        'a'.repeat(40),
      ),
    ).rejects.toThrow('type may not be empty')

    expect(git(root, 'status', '--short')).toBe('M  staged.md')
  })

  it('takes back the first clip when a later one cannot be moved', async () => {
    const { root, archive } = sharedCheckout('')

    await expect(
      moveCitedClipsProcessed(
        archive,
        [candidate(archive, A), candidate(archive, `${B}-gone`)],
        'a'.repeat(40),
      ),
    ).rejects.toThrow('clip-b-gone')

    expect(git(root, 'status', '--short')).toBe('M  staged.md')
  })
})

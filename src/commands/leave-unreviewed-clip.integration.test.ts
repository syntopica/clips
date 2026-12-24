import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Clip } from '../clips/clip.ts'
import type { SynthesizerIdentity } from '../synthesis/synthesizer-identity.ts'
import { clipTestMetadata } from '../testing/clip-test-metadata.ts'
import { fakeWorkerSynthesisPort } from '../testing/fake-worker-synthesis-port.ts'
import { git } from '../testing/git.ts'
import { initGitRepo } from '../testing/init-git-repo.ts'
import { ollamaWorkerAnswer } from '../testing/ollama-worker-answer.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { reuseUnreviewedDraft } from '../worker-synthesis/reuse-unreviewed-draft.ts'
import { workerSynthesizer } from '../worker-synthesis/worker-synthesizer.ts'
import { leaveUnreviewedClip } from './leave-unreviewed-clip.ts'

const PAGE = 'topics/a.md'
const DRAFT = '# A\n\nold a\n\n## New\n\nwritten\n'

const TODAY = '2026-09-30'

describe('leaveUnreviewedClip', () => {
  let worktree = ''
  let clip: Clip

  const page = (): string => readFileSync(join(worktree, PAGE), 'utf8')

  const synthesize = async (today: string, guidance = '') => {
    const { port, calls } = fakeWorkerSynthesisPort(
      ollamaWorkerAnswer({ pages: [PAGE], needs_claude: false, reason: 'r' }),
      ollamaWorkerAnswer({
        pages: [{ path: PAGE, content: DRAFT }],
        needs_claude: false,
        reason: 'r',
      }),
    )
    const result = await reuseUnreviewedDraft(
      workerSynthesizer(port, () => today),
    ).synthesize({ clipDirectory: clip.directory, worktree, guidance })
    return { result, steps: calls.map(({ step }) => step) }
  }

  const leave = async (identity: SynthesizerIdentity) =>
    leaveUnreviewedClip(
      clip,
      worktree,
      {
        verdict: 'pending',
        reason: 'review: still queued',
        pages: {
          paths: ['index.md', PAGE],
          pagesRead: [],
          identity,
        },
      },
      '',
    )

  beforeEach(() => {
    worktree = temporaryDir('unreviewed-wt-')
    initGitRepo(worktree)
    writeTestFiles(worktree, {
      'index.md': '- [[topics/a]] - about a\n',
      [PAGE]: '# A\n\nold a\n',
    })
    git(worktree, 'add', '-A')
    git(worktree, 'commit', '-qm', 'base')
    const directory = temporaryDir('unreviewed-clip-')
    writeTestFiles(directory, { 'index.md': 'Body.\n' })
    clip = {
      kind: 'clip',
      directory,
      bucket: 'pending',
      metadata: clipTestMetadata,
      state: { schema_version: 1, status: 'pending' },
    } as unknown as Clip
  })

  it('has the next run review the same draft without asking a model again', async () => {
    const first = await synthesize(TODAY)
    const drafted = page()

    expect(await leave(first.result.identity)).toBe('stopped')
    expect(page()).toBe('# A\n\nold a\n')

    const second = await synthesize('2026-10-01')

    expect(second.steps).toEqual([])
    expect(second.result.identity).toEqual(first.result.identity)
    expect(second.result.pagesTouched).toEqual([PAGE])
    expect(page()).toBe(drafted)
  })

  it('writes the clip again when its page has changed since', async () => {
    const first = await synthesize(TODAY)
    await leave(first.result.identity)
    writeFileSync(join(worktree, PAGE), '# A\n\nold a, revised\n')
    git(worktree, 'commit', '-qam', 'another clip')

    expect((await synthesize(TODAY)).steps).toEqual(['select', 'write'])
  })

  it('writes the clip again once it was refused', async () => {
    const first = await synthesize(TODAY)
    await leave(first.result.identity)

    const second = await synthesize(TODAY, 'refused: too long')

    expect(second.steps).toEqual(['select', 'write'])
  })

  it('leaves a draft of another transport to be written again', async () => {
    writeFileSync(join(worktree, PAGE), DRAFT)
    await leave({ model: 'm', promptSha256: 'p', boundary: 'interactive' })

    expect((await synthesize(TODAY)).steps).toEqual(['select', 'write'])
  })
})

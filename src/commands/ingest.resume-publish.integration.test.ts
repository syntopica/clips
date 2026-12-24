import { describe, expect, it, vi } from 'vitest'
import { git } from '../testing/git.ts'
import { installCommitMessageHook } from '../testing/install-commit-message-hook.ts'
import { BRAIN_ENGINE_PRESENT } from './brain-engine-present.ts'
import { advanceOrigin } from './ingest-test-advance-origin.ts'
import { PAGE_BODY } from './ingest-test-page-body.ts'
import { PAGE } from './ingest-test-page.ts'
import { refusedPublish } from './ingest-test-refused-publish.ts'
import { rerun } from './ingest-test-rerun.ts'

// The fixture copies the real index generator out of a brain checkout.
describe.skipIf(!BRAIN_ENGINE_PRESENT)(
  'clips ingest - resuming a publish a hook refused',
  () => {
    it('publishes the approved draft, reconciles the clip and grades it', async () => {
      const { brain, clips, brainOrigin } = await refusedPublish()
      installCommitMessageHook(brain)
      const grade = vi.fn().mockResolvedValue(0)
      const { exit, synthesize } = await rerun({ brain, clips }, { grade })
      expect(exit).toBe(0)
      expect(synthesize).not.toHaveBeenCalled()
      expect(git(brainOrigin, 'show', `main:${PAGE}`)).toContain(
        'A page written by the scripted synthesizer.',
      )
      expect(git(clips, 'ls-files', 'clips/processed')).toContain('state.json')
      expect(git(brain, 'branch', '--list', 'ingest/*')).toBe('')
      expect(grade).toHaveBeenCalledWith(brain, clips, [PAGE], 'scripted-model')
    })

    it('derives the index again when origin/main moved under it', async () => {
      const { brain, clips, brainOrigin } = await refusedPublish()
      installCommitMessageHook(brain)
      advanceOrigin(brainOrigin, {
        'index.md': '# Another index\n',
        'topics/other.md': PAGE_BODY.replace('Test Topic', 'Other'),
      })
      git(brain, 'pull', '-q', '--ff-only')
      const { exit, synthesize } = await rerun({ brain, clips })
      expect(exit).toBe(0)
      expect(synthesize).not.toHaveBeenCalled()
      const index = git(brainOrigin, 'show', 'main:index.md')
      expect(index).toContain('[[topics/test-topic]]')
      expect(index).toContain('[[topics/other]]')
      expect(index).not.toMatch(/^[<=>]{7}/mu)
      expect(
        git(
          brain,
          'for-each-ref',
          'refs/ingest-drafts',
          'refs/approved-publishes',
        ),
      ).toBe('')
    })

    it('keeps the draft untouched when a page conflicts', async () => {
      const { brain, clips, brainOrigin, worktree } = await refusedPublish()
      installCommitMessageHook(brain)
      advanceOrigin(brainOrigin, { [PAGE]: '# Written elsewhere\n' })
      git(brain, 'pull', '-q', '--ff-only')
      const staged = git(worktree, 'write-tree')
      const head = git(worktree, 'rev-parse', 'HEAD')
      const { exit, synthesize, output } = await rerun({ brain, clips })
      expect(exit).not.toBe(0)
      expect(output).toContain(`conflicts with origin/main in ${PAGE}`)
      expect(synthesize).not.toHaveBeenCalled()
      expect(git(worktree, 'write-tree')).toBe(staged)
      expect(git(worktree, 'rev-parse', 'HEAD')).toBe(head)
    })

    it('stops the clip, not the run, while the hook still refuses', async () => {
      const { brain, clips } = await refusedPublish()
      const refused = await rerun({ brain, clips })
      expect(refused.exit).not.toBe(0)
      expect(refused.output).toContain('[subject-empty]')
      expect(refused.synthesize).not.toHaveBeenCalled()
      installCommitMessageHook(brain)
      expect((await rerun({ brain, clips })).exit).toBe(0)
    })
  },
)

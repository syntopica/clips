import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { recordApprovedPublish } from '../publish/record-approved-publish.ts'
import { git } from '../testing/git.ts'
import { installCommitMessageHook } from '../testing/install-commit-message-hook.ts'
import { BRAIN_ENGINE_PRESENT } from './brain-engine-present.ts'
import { advanceOrigin } from './ingest-test-advance-origin.ts'
import { CLIP_ID } from './ingest-test-clip-id.ts'
import { PAGE_BODY } from './ingest-test-page-body.ts'
import { PAGE } from './ingest-test-page.ts'
import { refusedPublish } from './ingest-test-refused-publish.ts'
import { rerun } from './ingest-test-rerun.ts'

const HUB = 'topics/hub.md'
const DRAFT = `ingest/${CLIP_ID}`

// The fixture copies the real index generator out of a brain checkout.
describe.skipIf(!BRAIN_ENGINE_PRESENT)(
  'clips ingest - what counts as an approved draft',
  () => {
    it('refuses to edit a page a person reviewed since', async () => {
      const { brain, clips, brainOrigin, worktree } = await refusedPublish()
      installCommitMessageHook(brain)
      const hub = git(brain, 'show', 'main:topics/hub.md')
      // The approved draft also edits the hub, away from its first line.
      writeFileSync(join(worktree, HUB), `${hub}\n\n\n\nMore.\n`)
      git(worktree, 'add', HUB)
      await recordApprovedPublish(worktree, CLIP_ID)
      advanceOrigin(brainOrigin, {
        [HUB]: `---\nreviewed: true\n---\n\n${hub}\n`,
      })
      git(brain, 'pull', '-q', '--ff-only')
      const staged = git(worktree, 'write-tree')
      const { exit, output } = await rerun({ brain, clips })
      expect(exit).not.toBe(0)
      expect(output).toContain(`${HUB}: marked reviewed: true`)
      expect(git(worktree, 'write-tree')).toBe(staged)
    })

    it('does not take a staged ledger for an approval', async () => {
      const { brain, clips, brainOrigin } = await refusedPublish()
      installCommitMessageHook(brain)
      git(brain, 'update-ref', '-d', `refs/approved-publishes/${CLIP_ID}`)
      const before = git(brainOrigin, 'rev-parse', 'main')
      const { exit, output } = await rerun({ brain, clips })
      expect(exit).not.toBe(0)
      expect(output).toContain(`${DRAFT} kept by an earlier run`)
      expect(git(brainOrigin, 'rev-parse', 'main')).toBe(before)
    })

    it('does not publish a draft changed after its approval', async () => {
      const { brain, clips, brainOrigin, worktree } = await refusedPublish()
      installCommitMessageHook(brain)
      writeFileSync(join(worktree, PAGE), `${PAGE_BODY}\nSlipped in.\n`)
      git(worktree, 'add', PAGE)
      const before = git(brainOrigin, 'rev-parse', 'main')
      const { exit } = await rerun({ brain, clips })
      expect(exit).not.toBe(0)
      expect(git(brainOrigin, 'rev-parse', 'main')).toBe(before)
    })

    it('leaves a worktree with work outside the index to an operator', async () => {
      const { brain, clips, worktree } = await refusedPublish()
      installCommitMessageHook(brain)
      git(worktree, 'reset', '-q', '--', PAGE)
      const { exit, synthesize, output } = await rerun({ brain, clips })
      expect(exit).not.toBe(0)
      expect(output).toContain(`${DRAFT} kept by an earlier run`)
      expect(synthesize).not.toHaveBeenCalled()
      expect(git(brain, 'branch', '--list', DRAFT)).toContain(DRAFT)
    })
  },
)

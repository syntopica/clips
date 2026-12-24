import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { EXIT_CODE } from '../cli/exit-code.ts'
import { structuredFailure } from '../reconcile/structured-failure.ts'
import { git } from '../testing/git.ts'
import { installCommitMessageHook } from '../testing/install-commit-message-hook.ts'
import { requeueBrain } from './requeue-test-brain.ts'
import { runRequeue } from './requeue-test-run.ts'
import { requeueStore } from './requeue-test-store.ts'

const CLIP_ID = '01KYFX6NFRDVW03ZFJXQ6W1VVG'
const CLIP_NAME = '2026-07-26-example-com-t-01kyfx6n'
const NEEDS_CLAUDE = 'needs-claude'
const PENDING = 'pending'
const STATE_JSON = 'state.json'

const modelEscalated = structuredFailure(
  'synthesis',
  'MODEL_ESCALATED',
  'agy exited 1',
  false,
)

describe('requeue', () => {
  it('moves a transport-failed clip back to pending and pushes it', async () => {
    const store = requeueStore(modelEscalated)
    installCommitMessageHook(store)
    const result = await runRequeue(requeueBrain(), store, CLIP_ID)

    expect(result.exitCode).toBe(EXIT_CODE.success)
    expect(result.output).toContain('requeued to pending')

    // The move landed in the commit, not just in the worktree. This is the
    // half a hand-run `git mv` gets wrong: it stages the rename but keeps the
    // OLD blob for a file modified in the worktree, so the pushed clip would
    // still claim needs-claude.
    const committed = git(
      store,
      'show',
      `HEAD:clips/pending/2026/07/${CLIP_NAME}/${STATE_JSON}`,
    )
    expect(JSON.parse(committed)).toMatchObject({
      status: PENDING,
      failure: null,
    })
    expect(git(store, 'status', '--short')).toBe('')
    expect(git(store, 'rev-parse', 'HEAD')).toBe(
      git(store, 'rev-parse', 'origin/main'),
    )
  })

  it('leaves the clip alone when the failure is not a transport failure', async () => {
    const store = requeueStore(
      structuredFailure(
        'routing',
        'ROUTED_SENSITIVE',
        'example.com is sensitive',
        false,
      ),
    )
    const before = git(store, 'rev-parse', 'HEAD')
    const result = await runRequeue(requeueBrain(), store, CLIP_ID)

    expect(result.exitCode).toBe(EXIT_CODE.fatalLocal)
    expect(result.output).toContain('ROUTED_SENSITIVE')
    expect(git(store, 'rev-parse', 'HEAD')).toBe(before)
    const state = readFileSync(
      join(store, 'clips', NEEDS_CLAUDE, '2026', '07', CLIP_NAME, STATE_JSON),
      'utf8',
    )
    expect(JSON.parse(state)).toMatchObject({ status: NEEDS_CLAUDE })
  })

  it('refuses while an earlier run still keeps the ingest branch, and names the clear command', async () => {
    const store = requeueStore(modelEscalated)
    const brain = requeueBrain()
    git(
      brain,
      '-c',
      'user.email=test@example.com',
      '-c',
      'user.name=Test',
      'commit',
      '-q',
      '--allow-empty',
      '-m',
      'init',
    )
    git(brain, 'branch', `ingest/${CLIP_ID}`)
    const before = git(store, 'rev-parse', 'HEAD')
    const result = await runRequeue(brain, store, CLIP_ID)

    expect(result.exitCode).toBe(EXIT_CODE.fatalLocal)
    expect(result.output).toContain(`ingest/${CLIP_ID} is still kept`)
    expect(result.output).toContain(
      `git -C ${brain} branch -D ingest/${CLIP_ID}`,
    )
    expect(git(store, 'rev-parse', 'HEAD')).toBe(before)
  })

  it.each([
    ['index step', 'INDEX_MAP_FAILED'],
    ['formatter', 'CLAIM_REWRITE_FAILED'],
  ])('requeues a clip parked by the %s failing', async (_step, code) => {
    const store = requeueStore(
      structuredFailure('validation', code, 'the tool failed', false),
    )
    const result = await runRequeue(requeueBrain(), store, CLIP_ID)
    expect(result.exitCode).toBe(EXIT_CODE.success)
  })

  it('commits nothing while the archive is on another branch', async () => {
    const store = requeueStore(modelEscalated)
    git(store, 'switch', '-qc', 'side')
    const before = git(store, 'rev-parse', 'HEAD')
    const result = await runRequeue(requeueBrain(), store, CLIP_ID)

    expect(result.exitCode).toBe(EXIT_CODE.fatalLocal)
    expect(result.output).toContain('is on side, not main')
    expect(git(store, 'rev-parse', 'side')).toBe(before)
    expect(git(store, 'rev-parse', 'main')).toBe(before)
    expect(git(store, 'status', '--short')).toBe('')
  })

  it('needs a --clip, since there is no batch form of this', async () => {
    const result = await runRequeue(
      requeueBrain(),
      requeueStore(modelEscalated),
      null,
    )
    expect(result.exitCode).toBe(EXIT_CODE.fatalLocal)
    expect(result.output).toContain('--clip')
  })

  it('reports a filter that matches nothing and commits nothing', async () => {
    const store = requeueStore(modelEscalated)
    const before = git(store, 'rev-parse', 'HEAD')
    const result = await runRequeue(requeueBrain(), store, '01ZZZZZZ')
    expect(result.exitCode).toBe(EXIT_CODE.fatalLocal)
    expect(git(store, 'rev-parse', 'HEAD')).toBe(before)
  })
})

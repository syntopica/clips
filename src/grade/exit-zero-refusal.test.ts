import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { agySynthesisRunner } from '../agy/run-agy-synthesis.ts'
import { INTERACTIVE_MODEL } from '../synthesis/interactive-model.ts'
import { fakeCommand } from '../testing/fake-command.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { withFixtureSyntopicaConfig } from '../testing/with-fixture-syntopica-config.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { cursorGrader } from './cursor-grader.ts'
import { gradeWithFallback } from './grade-with-fallback.ts'
import { agyGradeRunner } from './run-agy-grade.ts'

const AGY_QUOTA =
  'Error: Individual quota reached. Please upgrade your subscription to increase your limits.'
const CODEX_CREDITS =
  'ERROR: Your workspace is out of credits. Ask your workspace owner to refill in order to continue.'

describe('a CLI that refuses and still exits 0', () => {
  let root = ''

  const onPath = (command: string, script: string): void => {
    vi.stubEnv(
      'PATH',
      `${fakeCommand(command, script)}:${process.env['PATH'] ?? ''}`,
    )
  }

  beforeEach(() => {
    root = temporaryDir('clips-exit-zero-')
    writeTestFiles(root, { 'a.md': 'Body.' })
    const envelope = JSON.stringify({ status: 'error', response: AGY_QUOTA })
    onPath('agy', `cat <<'EOF'\n${envelope}\nEOF`)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('names the spent agy quota to synthesis, where the fallback reads it', async () => {
    const run = await agySynthesisRunner('fine').run(root, 'prompt')

    expect(run.lastMessage).toBeNull()
    expect(run.stderrTail).toMatch(/individual quota reached/i)
  })

  it('names the spent agy quota to grading', async () => {
    const page = join(root, 'a.md')
    const run = await agyGradeRunner('fine').run(root, page, [], new Map())

    expect(run.lastMessage).toBeNull()
    expect(run.stderrTail).toMatch(/individual quota reached/i)
  })

  it('names the spent quota to grading when agy calls the run a success', async () => {
    const envelope = JSON.stringify({ status: 'SUCCESS', response: AGY_QUOTA })
    onPath('agy', `cat <<'EOF'\n${envelope}\nEOF`)
    const page = join(root, 'a.md')
    const run = await agyGradeRunner('fine').run(root, page, [], new Map())

    expect(run.lastMessage).toBeNull()
    expect(run.stderrTail).toMatch(/individual quota reached/i)
  })

  it('moves grading off codex when its credits are spent', async () => {
    onPath('codex', `echo '${CODEX_CREDITS}' >&2`)
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    const graded = { exitCode: 0, lastMessage: 'graded', stderrTail: '' }
    vi.spyOn(cursorGrader, 'run').mockResolvedValue(graded)

    const run = await withFixtureSyntopicaConfig(async () =>
      gradeWithFallback(INTERACTIVE_MODEL).run(
        root,
        join(root, 'a.md'),
        [],
        new Map(),
      ),
    )

    expect(run).toEqual(graded)
  })
})

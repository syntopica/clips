import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CODEX_IDENTITY_MODEL } from '../codex/codex-identity-model.ts'
import { INTERACTIVE_MODEL } from '../synthesis/interactive-model.ts'
import { withFixtureSyntopicaConfig } from '../testing/with-fixture-syntopica-config.ts'
import { cursorGrader } from './cursor-grader.ts'
import type { GradeRunner } from './grade-runner.ts'
import { gradeWithFallback } from './grade-with-fallback.ts'
import { runCodexGrade } from './run-codex-grade.ts'

const grade = async (author: string | null) =>
  withFixtureSyntopicaConfig(async () =>
    gradeWithFallback(author).run('/root', 'topics/a.md', [], new Map()),
  )

describe('gradeWithFallback', () => {
  const answered = { exitCode: 0, lastMessage: 'graded', stderrTail: '' }
  const codex = vi.fn<GradeRunner['run']>()
  const cursor = vi.fn<GradeRunner['run']>()

  beforeEach(() => {
    vi.spyOn(runCodexGrade, 'run').mockImplementation(codex)
    vi.spyOn(cursorGrader, 'run').mockImplementation(cursor)
    codex.mockReset().mockResolvedValue(answered)
    cursor.mockReset().mockResolvedValue(answered)
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
  })

  it('never hands codex a page codex wrote', async () => {
    await grade(CODEX_IDENTITY_MODEL)

    expect(codex).not.toHaveBeenCalled()
    expect(cursor).toHaveBeenCalledOnce()
  })

  it('refuses a page whose author it cannot place, codex included', async () => {
    await expect(grade('some-new-model')).rejects.toThrow(
      /author verifying itself/,
    )
    expect(codex).not.toHaveBeenCalled()
  })

  it.each([INTERACTIVE_MODEL, null])(
    'starts with codex when the author is %s',
    async (author) => {
      await grade(author)

      expect(codex).toHaveBeenCalledOnce()
      expect(cursor).not.toHaveBeenCalled()
    },
  )

  it('switches when codex is out of credits', async () => {
    codex.mockResolvedValue({
      exitCode: 1,
      lastMessage: null,
      stderrTail:
        'ERROR: Your workspace is out of credits. Ask your workspace owner to refill in order to continue.',
    })

    await grade(INTERACTIVE_MODEL)

    expect(cursor).toHaveBeenCalledOnce()
  })
})

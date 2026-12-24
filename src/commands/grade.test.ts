import { afterEach, expect, it, vi } from 'vitest'
import { EXIT_CODE } from '../cli/exit-code.ts'
import { selectGradeRunner } from '../grade/select-grade-runner.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { withFixtureSyntopicaConfig } from '../testing/with-fixture-syntopica-config.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { grade } from './grade.ts'

vi.mock('../grade/select-grade-runner.ts', () => ({
  selectGradeRunner: vi.fn(),
}))

afterEach(() => {
  vi.restoreAllMocks()
})

it('prints the verdict it has when the grader fails on a later page', async () => {
  const brain = temporaryDir('clips-grade-')
  const page = '---\nsources:\n  - sources/note.md\n---\nBody.\n'
  writeTestFiles(brain, {
    'brain/topics/one.md': page,
    'brain/topics/two.md': page,
    'brain/sources/note.md': 'a note',
  })
  const run = vi
    .fn()
    .mockResolvedValueOnce({
      exitCode: 0,
      lastMessage: JSON.stringify({
        unsupported: [{ claim: 'the first claim', why: 'not there' }],
        uncheckable: [],
        misattributed: [],
        summary: 'One.',
        verdict: 'unsupported',
      }),
      stderrTail: '',
    })
    .mockRejectedValueOnce(new Error('coordinator refused'))
  vi.mocked(selectGradeRunner).mockReturnValue({
    evidenceCeilingBytes: 1_000_000,
    run,
  })
  let printed = ''
  vi.spyOn(process.stdout, 'write').mockImplementation((text) => {
    printed += String(text)
    return true
  })

  const exit = await withFixtureSyntopicaConfig(async () =>
    grade(brain, brain, ['topics/one.md', 'topics/two.md'], null),
  )

  expect(exit).toBe(EXIT_CODE.clipsStopped)
  expect(printed).toContain('the first claim')
  expect(printed).toMatch(/topics\/two\.md.*coordinator refused/s)
  expect(printed).toContain('1 not graded')
})

import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { EXIT_CODE } from '../cli/exit-code.ts'
import { OPENROUTER_GRADE_TIER } from '../grade/openrouter-grade-tier.ts'
import { runCodexGrade } from '../grade/run-codex-grade.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { withFixtureSyntopicaConfig } from '../testing/with-fixture-syntopica-config.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { grade } from './grade.ts'

vi.mock('../config/configured-runner.ts', () => ({
  configuredRunner: (lane: string) => (lane === 'grade' ? 'codex' : 'worker'),
}))

const ledgerOf = (clipId: string, model: string, page: string): string =>
  JSON.stringify({
    schemaVersion: 1,
    clipId,
    clipFormatVersion: 1,
    contentSha256: 'a'.repeat(64),
    clipRepoCommit: 'b'.repeat(40),
    clipSourcePath: 'clips/pending/2026/07/example',
    brainBaseCommit: 'c'.repeat(40),
    processedAt: '2026-07-27T15:00:00Z',
    reviewedAt: '2026-07-27T15:02:00Z',
    pagesTouched: [page],
    synthesizer: {
      model,
      promptSha256: 'd'.repeat(64),
      toolVersion: '0.1.0',
      boundary: 'none',
    },
  })

let printed = ''

beforeEach(() => {
  printed = ''
  vi.spyOn(process.stderr, 'write').mockReturnValue(true)
  vi.spyOn(process.stdout, 'write').mockImplementation((text) => {
    printed += String(text)
    return true
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

it('refuses the model the ledger names for a page, and grades the others', async () => {
  const brain = temporaryDir('clips-grade-')
  const page = '---\nsources:\n  - sources/note.md\n---\nBody.\n'
  const first = '01KYFX6NFRDVW03ZFJXQ6W1VVG'
  const second = '01KYGGCNH0HN292WZ1VQGVR2XW'
  const third = '01KYJPFKVB23TAJJ6YKXEX3CMN'
  writeTestFiles(brain, {
    'brain/topics/one.md': page,
    'brain/topics/two.md': page,
    'brain/sources/note.md': 'a note',
    // The last run to touch a page is not the only one that wrote it.
    [`brain/.ingest/clips/${first}.json`]: ledgerOf(
      first,
      'worker:codex/some-model',
      'brain/topics/one.md',
    ),
    [`brain/.ingest/clips/${second}.json`]: ledgerOf(
      second,
      `worker:${OPENROUTER_GRADE_TIER}/some-model`,
      'brain/topics/one.md',
    ),
    [`brain/.ingest/clips/${third}.json`]: ledgerOf(
      third,
      `worker:${OPENROUTER_GRADE_TIER}/some-model`,
      'brain/topics/two.md',
    ),
  })
  const run = vi.spyOn(runCodexGrade, 'run').mockResolvedValue({
    exitCode: 0,
    lastMessage: JSON.stringify({
      unsupported: [],
      uncheckable: [],
      misattributed: [],
      summary: 'Clean.',
      verdict: 'clean',
    }),
    stderrTail: '',
  })

  const exit = await withFixtureSyntopicaConfig(async () =>
    grade(brain, brain, ['topics/one.md', 'topics/two.md'], null),
  )

  expect(run).toHaveBeenCalledOnce()
  expect(exit).toBe(EXIT_CODE.clipsStopped)
  expect(printed).toMatch(/topics\/one\.md.*author verifying itself/su)
  expect(printed).toContain('1 not graded')
})

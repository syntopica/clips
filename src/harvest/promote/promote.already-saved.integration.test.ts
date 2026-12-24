import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { clipMetadata } from '../../commands/ingest-test-clip-metadata.ts'
import { CLIP_RELATIVE } from '../../commands/ingest-test-clip-relative.ts'
import { pendingState } from '../../commands/ingest-test-pending-state.ts'
import { temporaryDir } from '../../testing/temporary-dir.ts'
import { triageOutputPath } from '../triage/triage-output-path.ts'
import { promote } from './promote.ts'
import { readPromoteFailures } from './read-promote-failures.ts'
import { writePromoteFailures } from './write-promote-failures.ts'

it('takes an article that was saved another way off the failure list', async () => {
  const brain = temporaryDir('promote-brain-')
  const clips = temporaryDir('promote-clips-')
  const run = triageOutputPath(brain, '2026-08-06')
  mkdirSync(run, { recursive: true })
  writeFileSync(
    join(run, 'other.md'),
    '## Ingest (1)\n\n- [T](https://example.com/) - why\n',
  )
  await writePromoteFailures(run, [
    {
      url: 'https://example.com/',
      title: 'T',
      topic: 'other',
      attempts: 1,
      lastError: '403',
      lastAttemptAt: '2026-08-06T00:00:00Z',
    },
  ])
  mkdirSync(join(clips, CLIP_RELATIVE), { recursive: true })
  for (const [name, text] of Object.entries({
    'metadata.json': clipMetadata('public'),
    'state.json': pendingState,
    'index.md': '# t\n',
  }))
    writeFileSync(join(clips, CLIP_RELATIVE, name), text)

  expect(await promote(brain, clips, '2026-08-06')).toBe(0)

  expect(await readPromoteFailures(run)).toEqual([])
})

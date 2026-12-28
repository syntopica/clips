import { spawnSync } from 'node:child_process'
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { brainEngineRoot } from './brain-engine-root.ts'

const ENGINE = join(import.meta.dirname, '..', '..')
const BRAIN = brainEngineRoot()

// The example validates its configuration against the schema in a brain checkout.
describe.skipIf(BRAIN === null)('the README example', () => {
  it('finds the wrong quote, then nothing once it is corrected', () => {
    const script = /```bash\n(git init -q -b main demo\n[\s\S]*?)```/u.exec(
      readFileSync(join(ENGINE, 'README.md'), 'utf8'),
    )?.[1]
    const directory = mkdtempSync(join(tmpdir(), 'clips-readme-'))
    try {
      symlinkSync(ENGINE, join(directory, 'syntopica-clips'))
      symlinkSync(String(BRAIN), join(directory, 'syntopica-brain'))
      const run = (command: string): ReturnType<typeof spawnSync> =>
        spawnSync('bash', ['-ec', command], {
          cwd: directory,
          encoding: 'utf8',
        })

      const wrong = run(String(script))
      expect(wrong.stdout).toContain(
        'topics/ferry.md: [S1] is quoted "The last ferry leaves at seven." and the source does not contain it',
      )
      expect(wrong.stdout).toContain('\n1 finding\n')
      expect(wrong.status).toBe(2)

      const page = join(directory, 'demo/brain/topics/ferry.md')
      writeFileSync(page, readFileSync(page, 'utf8').replace('seven', 'six'))
      const fixed = run('syntopica-clips/clips.sh --data demo audit')
      expect(fixed.stdout).toContain('\n0 findings\n')
      expect(fixed.status).toBe(0)
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  })
})

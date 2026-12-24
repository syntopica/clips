import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import type { SyntopicaConfig } from '../config/syntopica-config.ts'
import { doctorIngestReadiness } from './doctor-ingest-readiness.ts'

const repository = (): string => {
  const path = mkdtempSync(join(tmpdir(), 'clips-ingest-'))
  execFileSync('git', ['init', '--quiet', '--initial-branch=main', path])
  return path
}

const configFor = (dataRoot: string, archive: string): SyntopicaConfig =>
  ({ dataRoot, archive }) as SyntopicaConfig

test('a fresh instance is reported, not failed', () => {
  const check = doctorIngestReadiness(configFor(repository(), repository()))
  expect(check.passed).toBe(true)
  expect(check.message).toContain('wiki has no commit')
  expect(check.message).toContain('archive has no origin/main')
})

const published = (): string => {
  const path = repository()
  const git = (...args: string[]): void => {
    execFileSync('git', ['-C', path, ...args])
  }
  git('config', 'user.name', 'Test')
  git('config', 'user.email', 'test@example.com')
  git('commit', '--quiet', '--allow-empty', '--message=start')
  git('update-ref', 'refs/remotes/origin/main', 'HEAD')
  return path
}

test('both repositories on main and equal to origin are ready', () => {
  const check = doctorIngestReadiness(configFor(published(), published()))
  expect(check.message).toBe('ingest: ready to publish')
})

test('another branch or a commit ahead is not ready', () => {
  const [wiki, archive] = [published(), published()]
  execFileSync('git', ['-C', wiki, 'switch', '--quiet', '--create', 'draft'])
  execFileSync('git', [
    '-C',
    archive,
    'commit',
    '--quiet',
    '--allow-empty',
    '--message=more',
  ])
  const check = doctorIngestReadiness(configFor(wiki, archive))
  expect(check.code).toBe('ingest_out_of_step')
  expect(check.message).toContain('wiki is on draft, not main')
  expect(check.message).toContain('archive main differs from origin/main')
})

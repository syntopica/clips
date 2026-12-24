import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { EXIT_CODE } from '../cli/exit-code.ts'
import { git } from '../testing/git.ts'
import { initGitRepo } from '../testing/init-git-repo.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { runIngestPreflightChecks } from './run-ingest-preflight-checks.ts'

it('tells a repository out of step or out of reach from a fatal error', async () => {
  const base = temporaryDir('ingest-preflight-')
  const root = join(base, 'checkout')
  mkdirSync(join(root, 'clips', 'pending'), { recursive: true })
  initGitRepo(root)
  writeFileSync(join(root, 'page.md'), 'page\n')
  git(root, 'add', '.')
  git(root, 'commit', '-qm', 'init')
  git(base, 'init', '-q', '--bare', '-b', 'main', 'origin.git')
  git(root, 'remote', 'add', 'origin', join(base, 'origin.git'))
  git(root, 'push', '-q', '-u', 'origin', 'main')
  const repositories = { brain: root, clips: root }
  const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true)
  try {
    expect(await runIngestPreflightChecks(repositories)).toBeNull()

    const capture = join(root, 'clips', 'pending', 'new.md')
    writeFileSync(capture, 'no commit has it\n')
    expect(await runIngestPreflightChecks(repositories)).toBe(
      EXIT_CODE.repositoryNotReady,
    )
    expect(stderr).toHaveBeenLastCalledWith(
      expect.stringContaining('1 uncommitted file(s) under clips/pending'),
    )
    rmSync(capture)

    git(root, 'commit', '-q', '--allow-empty', '-m', 'not pushed yet')
    expect(await runIngestPreflightChecks(repositories)).toBe(
      EXIT_CODE.repositoryNotReady,
    )
    expect(stderr).toHaveBeenLastCalledWith(
      expect.stringContaining('differs from origin/main'),
    )

    rmSync(join(base, 'origin.git'), { recursive: true })
    expect(await runIngestPreflightChecks(repositories)).toBe(
      EXIT_CODE.repositoryNotReady,
    )
    expect(stderr).toHaveBeenLastCalledWith(
      expect.stringMatching(/could not be fetched: .*\n$/u),
    )
  } finally {
    stderr.mockRestore()
  }
})

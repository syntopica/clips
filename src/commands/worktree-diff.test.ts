import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { sensitiveDiffRefusal } from '../review/sensitive-diff-refusal.ts'
import { git } from '../testing/git.ts'
import { initGitRepo } from '../testing/init-git-repo.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { worktreeChangedPaths } from './worktree-changed-paths.ts'
import { worktreeDiff } from './worktree-diff.ts'

const PAGE = 'people/año.md'

const changedRepository = (settings: readonly string[]): string => {
  const root = temporaryDir('worktree-diff-')
  initGitRepo(root)
  mkdirSync(join(root, 'people'))
  writeFileSync(join(root, PAGE), 'before\n')
  git(root, 'add', '-A')
  git(root, 'commit', '-m', 'page')
  for (const name of settings) git(root, 'config', name, 'true')
  git(root, 'config', 'color.ui', 'always')
  writeFileSync(join(root, PAGE), 'after\n')
  writeFileSync(join(root, 'people', 'new.md'), 'created\n')
  return root
}

describe('worktreeDiff', () => {
  it.each([[[]], [['diff.noprefix']], [['diff.mnemonicprefix']]])(
    'spells its headers one way under %j, so a sensitive page is refused',
    async (settings) => {
      const root = changedRepository(settings)
      const paths = [PAGE, 'people/new.md']

      const diff = await worktreeDiff(root, paths)

      expect(diff).toContain(`diff --git a/${PAGE} b/${PAGE}\n`)
      expect(diff).toContain('+created')
      expect(sensitiveDiffRefusal(diff, [])).toContain('people/')
      expect(await worktreeChangedPaths(root, paths)).toEqual(paths)
    },
  )
})

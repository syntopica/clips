/** Removes the variables git exports to a hook that name a repository.
 *
 * They outrank `git -C`, so a fixture's `git init`, `config` and `commit` land
 * in the repository the hook runs for. On 2026-12-24 a push from a linked
 * worktree, where git sets GIT_DIR, left the main checkout marked bare, with
 * the test identity and a branch made by a test. */
export const dropHookGitVariables = (environ: NodeJS.ProcessEnv): void => {
  for (const name of [
    'GIT_DIR',
    'GIT_WORK_TREE',
    'GIT_INDEX_FILE',
    'GIT_COMMON_DIR',
    'GIT_PREFIX',
  ])
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- an environment variable set to undefined becomes the string "undefined"
    delete environ[name]
}

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { advanceOrigin } from '../commands/ingest-test-advance-origin.ts'
import { repositoryWithOrigin } from '../commands/ingest-test-repository-with-origin.ts'
import { git } from '../testing/git.ts'
import { installHook } from '../testing/install-hook.ts'
import { publishCitedLedgers } from './publish-cited-ledgers.ts'

const LEDGER = '.ingest/clips/01M097NSDE2AS0S4N9YY2WXHFP.json'
const PAGE = 'topics/a.md'
const EDIT = 'edited by another session\n'

describe('publishCitedLedgers', () => {
  let wiki: string
  let origin: string

  const publish = async (): Promise<string> =>
    publishCitedLedgers(
      wiki,
      [{ path: LEDGER, text: '{"local":true}\n' }],
      'chore(brain): reconcile',
    )

  beforeEach(() => {
    const fixture = repositoryWithOrigin('cited', { [PAGE]: 'page\n' })
    wiki = fixture.clone
    origin = fixture.origin
  })

  it('publishes on top of what another machine pushed meanwhile', async () => {
    advanceOrigin(origin, { 'topics/b.md': 'new\n' })
    writeFileSync(join(wiki, PAGE), EDIT)

    expect(await publish()).toBe(git(origin, 'rev-parse', 'main'))

    expect(git(origin, 'show', `main:${LEDGER}`)).toBe('{"local":true}')
    expect(git(origin, 'show', 'main:topics/b.md')).toBe('new')
    expect(git(wiki, 'status', '--short')).toBe(`M ${PAGE}`)
  })

  it('leaves no ledger behind when the commit is refused', async () => {
    writeFileSync(join(wiki, 'staged.md'), EDIT)
    git(wiki, 'add', 'staged.md')
    installHook(wiki, 'pre-commit', 'echo "not now" >&2; exit 1')

    await expect(publish()).rejects.toThrow('not now')

    expect(existsSync(join(wiki, LEDGER))).toBe(false)
    expect(git(wiki, 'status', '--short')).toBe('A  staged.md')
  })

  it('starts no rebase over an unpublished commit that conflicts', async () => {
    writeFileSync(join(wiki, PAGE), EDIT)
    git(wiki, 'commit', '-qam', 'from another session')
    advanceOrigin(origin, { [PAGE]: 'from another machine\n' })

    await expect(publish()).rejects.toThrow('kept')

    expect(git(wiki, 'status')).not.toContain('rebase')
    expect(git(wiki, 'log', '--format=%s', '-2')).toBe(
      'chore(brain): reconcile\nfrom another session',
    )
    expect(git(wiki, 'status', '--short')).toBe('')
  })

  it('writes no conflict markers into an uncommitted edit', async () => {
    advanceOrigin(origin, { [PAGE]: 'from another machine\n' })
    writeFileSync(join(wiki, PAGE), EDIT)

    await expect(publish()).rejects.toThrow('kept')

    expect(readFileSync(join(wiki, PAGE), 'utf8')).toBe(EDIT)
  })

  it('does not replace a ledger another machine published', async () => {
    advanceOrigin(origin, { [LEDGER]: '{"other":true}\n' })

    await expect(publish()).rejects.toThrow('already')

    expect(git(origin, 'show', `main:${LEDGER}`)).toBe('{"other":true}')
    expect(readFileSync(join(wiki, LEDGER), 'utf8')).toBe('{"other":true}\n')
    expect(git(wiki, 'status', '--short')).toBe('')
  })
})

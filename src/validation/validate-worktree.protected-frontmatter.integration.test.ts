import { describe, expect, it } from 'vitest'
import { git } from '../testing/git.ts'
import { BRAIN } from './validate-worktree-fixture-brain-root.ts'
import { newBrain } from './validate-worktree-fixture-new-brain.ts'
import { PAGE_PATH } from './validate-worktree-fixture-page-path.ts'
import { PAGE } from './validate-worktree-fixture-page.ts'
import { write } from './validate-worktree-fixture-write.ts'
import { validateWorktree } from './validate-worktree.ts'

/** PAGE with more frontmatter ahead of its sources. */
const pageWith = (fields: string): string =>
  PAGE.replace('sources:', `${fields}sources:`)

const RECORDED =
  "contradictions:\n  - 'a says 1: b says 2'\n  - c and d differ\n"

/** What the gate says about replacing `committed` with `draft`. */
const verdict = async (
  committed: string | null,
  draft: string,
): Promise<string> => {
  const root = newBrain()
  if (committed !== null) {
    write(root, PAGE_PATH, committed)
    git(root, 'add', '.')
    git(root, 'commit', '-qm', 'page')
  }
  write(root, PAGE_PATH, draft)
  const result = await validateWorktree(BRAIN, root)
  return result.ok ? 'ok' : result.failure.reason
}

describe('validateWorktree: recorded contradictions', () => {
  it.each([
    ['one entry', "contradictions:\n  - 'a says 1: b says 2'\n"],
    ['the field', ''],
  ])('refuses a draft that drops %s', async (_what, fields) => {
    expect(await verdict(pageWith(RECORDED), pageWith(fields))).toContain(
      'contradictions: lost',
    )
  })

  it('accepts entries requoted, reflowed, reordered and added to', async () => {
    const draft = pageWith(
      'contradictions:\n  - c and d\n    differ\n  - "a says 1: b says 2"\n  - e says 5, f says 6\n',
    )
    expect(await verdict(pageWith(RECORDED), draft)).toBe('ok')
  })

  it('protects one written on the key line', async () => {
    const committed = pageWith('contradictions: A says 1, B says 2\n')
    expect(await verdict(committed, PAGE)).toContain('A says 1, B says 2')
    expect(
      await verdict(
        committed,
        pageWith('contradictions:\n  - A says 1, B says 2\n  - new one\n'),
      ),
    ).toBe('ok')
  })
})

describe('validateWorktree: the marks of a person', () => {
  it.each(['reviewed: true\n', 'last_verified: 2027-01-05\n'])(
    'refuses a new page or an edit that adds %j',
    async (field) => {
      expect(await verdict(null, pageWith(field))).toContain('only a person')
      expect(await verdict(PAGE, pageWith(field))).toContain('only a person')
    },
  )

  it('refuses a moved verification date and accepts one left alone', async () => {
    const committed = pageWith('last_verified: 2027-01-05\n')
    expect(
      await verdict(committed, pageWith('last_verified: 2027-02-05\n')),
    ).toContain('last_verified:')
    expect(await verdict(committed, `${committed}\nMore.\n`)).toBe('ok')
  })
})

describe('validateWorktree: the verification field', () => {
  const FIELD = 'verification:'
  const EXEMPT = 'verification: exempt\n'

  it.each([
    EXEMPT,
    'verification :  exempt\n',
    '? verification\n: exempt\n',
    'verification:\n  exempt\n',
  ])('refuses a new page or an edit that adds %j', async (field) => {
    expect(await verdict(null, pageWith(field))).toContain(FIELD)
    expect(await verdict(PAGE, pageWith(field))).toContain(FIELD)
  })

  it('refuses a carriage return hiding the field in another one', async () => {
    const draft = PAGE.replace(
      'type: project',
      'type: project\rverification: exempt',
    )
    expect(await verdict(null, draft)).toContain(FIELD)
  })

  it('refuses a changed or dropped value', async () => {
    expect(
      await verdict(pageWith('verification: manual\n'), pageWith(EXEMPT)),
    ).toContain(FIELD)
    expect(await verdict(pageWith(EXEMPT), PAGE)).toContain(FIELD)
  })

  it('lets a page that has it be updated, and prose name it', async () => {
    const page = pageWith(EXEMPT)
    expect(await verdict(page, `${page}\nMore.\n`)).toBe('ok')
    expect(await verdict(null, `${PAGE}\nverification: exempt\n`)).toBe('ok')
  })
})

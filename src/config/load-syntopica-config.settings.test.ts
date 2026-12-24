import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { syntopicaConfigTestState } from '../testing/syntopica-config-test-state.ts'
import { loadSyntopicaConfig } from './load-syntopica-config.ts'

/** The fixture instance's configuration with these local settings over it. */
const loadWith = (local: Record<string, unknown>) => {
  const { data } = syntopicaConfigTestState()
  writeFileSync(join(data, 'syntopica.local.json'), JSON.stringify(local))
  return loadSyntopicaConfig(data, {})
}

describe('loadSyntopicaConfig settings', () => {
  it('loads a screening scope that names a web address', () => {
    const screeningScope =
      'Articles about agents, like the ones on https://example.com, and nothing else.'
    expect(loadWith({ capture: { screeningScope } }).screeningScope).toBe(
      screeningScope,
    )
  })

  it('names the setting of a remote with credentials', () => {
    expect(() =>
      loadWith({
        clips: { inboxRepositoryUrl: 'https://user:private@example.test/r' },
      }),
    ).toThrow('clips.inboxRepositoryUrl: ')
  })

  it.each(['elsewhere/notes', 'brain'])(
    'refuses the page directory %s, which no command could use',
    (page) => {
      expect(() => loadWith({ brain: { pages: [page] } })).toThrow(
        'brain.pages must sit under the directory holding brain.index',
      )
    },
  )
})

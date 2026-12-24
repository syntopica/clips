import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { configuredPath } from './configured-path.ts'

const instance = (tracked: object, local?: object): string => {
  const root = temporaryDir('clips-configured-path-')
  writeTestFiles(root, {
    'syntopica.config.json': JSON.stringify(tracked),
    ...(local === undefined
      ? {}
      : { 'syntopica.local.json': JSON.stringify(local) }),
  })
  return root
}

describe('configuredPath', () => {
  it('falls back to the default of the schema', () => {
    const root = instance({})
    expect(configuredPath(root, 'clips.archive')).toBe(join(root, 'clips'))
  })

  it('lets the local file win over the tracked one', () => {
    const root = instance(
      { clips: { archive: 'tracked' } },
      { clips: { archive: 'local' } },
    )
    expect(configuredPath(root, 'clips.archive')).toBe(join(root, 'local'))
  })

  it.each([{}, { brain: { sources: ' ' } }, { brain: { sources: 1 } }])(
    'refuses a field that names no path: %j',
    (document) => {
      expect(() =>
        configuredPath(instance(document), 'brain.sources'),
      ).toThrow()
    },
  )
})

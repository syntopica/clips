import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { newRepositoryWithOrigin } from '../state/clip-state-fixture-new-repository-with-origin.ts'
import type { PullTestBrain } from './pull-test-brain.ts'

/** The archive lives inside the brain, as the instance lays it out. */
export const brainWithArchive = (): PullTestBrain => {
  const brain = newRepositoryWithOrigin()
  const archive = join(brain, 'clips')
  mkdirSync(archive, { recursive: true })
  return { brain, archive }
}

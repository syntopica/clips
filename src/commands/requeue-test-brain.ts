import { execFileSync } from 'node:child_process'
import { temporaryDir } from '../testing/temporary-dir.ts'

/** A wiki repository with nothing in it: requeue only takes its lock. */
export const requeueBrain = (): string => {
  const brain = temporaryDir('requeue-brain-')
  execFileSync('git', ['init', '-q', '-b', 'main', brain])
  return brain
}

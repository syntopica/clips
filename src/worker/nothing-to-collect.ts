import type { WorkerJobState } from './worker-job-state.ts'
import { WORKER_TERMINAL_STATES } from './worker-terminal-states.ts'

/** Whether a job has ended with no output row left. One that ended with its
 * output still there answered between two looks at it. */
export const nothingToCollect = ({ state, result }: WorkerJobState): boolean =>
  WORKER_TERMINAL_STATES.has(state) && result?.control !== null

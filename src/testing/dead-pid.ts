import { spawnSync } from 'node:child_process'

/** The pid of a process that has just ended. An invented large number will not
 * do: `ps` on macOS refuses it instead of finding no such process. */
export const deadPid = (): number => spawnSync('true').pid

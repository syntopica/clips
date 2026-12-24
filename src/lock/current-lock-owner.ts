import { hostname } from 'node:os'
import type { LockOwner } from './lock-owner.ts'
import { processStartTime } from './process-start-time.ts'
import { PROCESS_START_UNKNOWN } from './process-start-unknown.ts'

export const currentLockOwner = async (): Promise<LockOwner> => ({
  pid: process.pid,
  hostname: hostname(),
  startedAt: new Date().toISOString(),
  processStartTime:
    (await processStartTime(process.pid)) ?? PROCESS_START_UNKNOWN,
  command: 'clips ingest',
})

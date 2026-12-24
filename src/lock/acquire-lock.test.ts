import { spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { hostname } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { deadPid } from '../testing/dead-pid.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { acquireLock } from './acquire-lock.ts'
import { LockHeldError } from './lock-held-error.ts'
import { releaseLock } from './release-lock.ts'
import { takeOverStaleLock } from './take-over-stale-lock.ts'

const owner = (pid: number, processStartTime = 'Mon Jan  1 00:00:00 2024') =>
  JSON.stringify({
    pid,
    hostname: hostname(),
    startedAt: '2024-01-01T00:00:00Z',
    processStartTime,
    command: 'clips ingest',
  })

const locked = (text: string): string => {
  const repository = temporaryDir('clips-lock-')
  writeTestFiles(repository, { '.ingest/lock/owner.json': text })
  return repository
}

const DEAD = deadPid()

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('acquireLock', () => {
  it('gives a stale lock to exactly one of several processes', async () => {
    const repository = locked(owner(DEAD))
    const start = join(repository, 'start')
    // Each one stays until all have tried: the lock of a process that has ended
    // is stale again, and a slow one is right to take it.
    const program = `
      import { existsSync } from 'node:fs'
      import { acquireLock } from ${JSON.stringify(new URL('acquire-lock.ts', import.meta.url).href)}
      process.stdin.resume()
      while (!existsSync(${JSON.stringify(start)}));
      process.stdout.write(await acquireLock(${JSON.stringify(repository)}).then(
        () => 'held', () => 'refused'))`
    const children = Array.from({ length: 4 }, () =>
      spawn(process.execPath, ['--input-type=module', '--eval', program]),
    )
    const runs = children.map(
      async (child) =>
        new Promise<string>((resolve) => {
          child.stdout.once('data', (chunk) => {
            resolve(String(chunk))
          })
          child.once('close', () => {
            resolve('ended without an answer')
          })
        }),
    )
    setTimeout(() => {
      writeFileSync(start, '')
    }, 500)
    const answers = await Promise.all(runs)
    for (const child of children) child.stdin.end()
    expect(answers.toSorted()).toEqual([
      'held',
      'refused',
      'refused',
      'refused',
    ])
  })

  it('leaves a lock alone that changed hands since it was read', async () => {
    const repository = locked(owner(process.pid))
    const directory = join(repository, '.ingest/lock')
    expect(await takeOverStaleLock(directory, owner(DEAD))).toBe(false)
    expect(readFileSync(join(directory, 'owner.json'), 'utf8')).toBe(
      owner(process.pid),
    )
  })

  it('keeps a lock whose owner ps cannot tell about', async () => {
    const repository = locked(owner(DEAD))
    vi.stubEnv('PATH', repository)
    await expect(acquireLock(repository)).rejects.toThrow(LockHeldError)
  })

  it('is free again after its release', async () => {
    const repository = locked(owner(DEAD))
    await acquireLock(repository)
    await expect(acquireLock(repository)).rejects.toThrow(LockHeldError)
    await releaseLock(repository)
    expect(existsSync(join(repository, '.ingest/lock'))).toBe(false)
  })
})

export class LockHeldError extends Error {
  readonly reason: string

  constructor(reason: string) {
    super(`another ingest run holds the lock: ${reason}`)
    this.name = 'LockHeldError'
    this.reason = reason
  }
}

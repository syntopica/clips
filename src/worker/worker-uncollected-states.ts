/** How a job ends when nobody ran it or collected its answer in time, which
 * says nothing about what it was asked. */
export const WORKER_UNCOLLECTED_STATES: ReadonlySet<string> = new Set([
  'expired',
  'unacked_expired',
  'cancelled',
  'superseded',
])

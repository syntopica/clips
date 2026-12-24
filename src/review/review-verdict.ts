/** SPEC:374-392. `skip` leaves the clip pending; `claude` routes it to
 * needs-claude with REVIEWER_ESCALATED; `quit` ends the run cleanly. `pending`
 * and `exhausted` are no verdict at all: the review did not finish, so the clip
 * stays pending with no rejection recorded, and `exhausted` also ends the run
 * because the reviewer has no capacity for the next clip either. */
export type ReviewVerdict =
  'apply' | 'skip' | 'claude' | 'quit' | 'pending' | 'exhausted'

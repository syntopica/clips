/** How long a message without a body holds the sweep window back. A body that
 * has not been downloaded within a week was evicted or never existed, and
 * waiting for it would make every run read all mail since. */
export const MISSING_BODY_DAYS = 7

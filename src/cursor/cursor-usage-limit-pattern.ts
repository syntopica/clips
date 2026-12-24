/** What cursor-agent prints when the account's included usage is spent:
 * `ActionRequiredError: You've hit your usage limit`.
 *
 * Taken from users' reports of refused print-mode runs, not from a refusal
 * seen here. `rate limit` is left out on purpose: it is a different message for
 * a wait of minutes, and it says nothing about the clips behind this one. */
export const CURSOR_USAGE_LIMIT_PATTERN = /you['’]ve hit your usage limit/iu

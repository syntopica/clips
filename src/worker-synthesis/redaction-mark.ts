/** What the worker's transport writes over anything shaped like a credential
 * before a prompt leaves the machine. It errs toward masking: "Claude Code in
 * 2026" reads to it as a one-time code, so ordinary years come back masked. */
export const REDACTION_MARK = '[REDACTED]'

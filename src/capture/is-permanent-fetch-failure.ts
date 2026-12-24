/** Whether a failed fetch would fail the same way tomorrow.
 *
 * `page_transport.py` exits 65 when the far end gave a final answer - a 404, a
 * 403, a file that is not a page - and 2 for an address it will not ask for.
 * Everything else is worth another attempt: its own 75, and any fault on this
 * machine, such as a locked keychain, a missing interpreter or a script that
 * crashed, which Python reports as 1 and which says nothing about the page. */
export const isPermanentFetchFailure = (error: unknown): boolean => {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? error.code
      : undefined
  return code === 65 || code === 2
}

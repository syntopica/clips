/** Whether a failed fetch would fail the same way tomorrow.
 *
 * `page_transport.py` exits 1 or 2 when the far end gave a final answer - a 404,
 * a 403, a file that is not a page. Everything else is worth another attempt:
 * its own 75, and any fault on this machine, such as a locked keychain or a
 * missing interpreter, which says nothing about the page. */
export const isPermanentFetchFailure = (error: unknown): boolean => {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? error.code
      : undefined
  return code === 1 || code === 2
}

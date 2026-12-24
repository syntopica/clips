/** The longest single argument the system starts a process with. Linux allows
 * 128 KiB with its closing NUL, whatever room the whole list has; elsewhere
 * only the list is limited. */
export const argumentCeilingBytes = (): number =>
  process.platform === 'linux' ? 128 * 1024 - 1 : Number.POSITIVE_INFINITY

import type { CliArguments } from './cli-arguments.ts'

import { COMMAND_FLAGS } from './command-flags.ts'
import { COMMANDS } from './commands.ts'
import { flagConflict } from './flag-conflict.ts'
import { isHelpRequest } from './is-help-request.ts'
import { parseOptions } from './parse-options.ts'

/** The command, then its flags. Both halves are tables: `COMMANDS` decides the
 * first argument, `COMMAND_FLAGS` which flags that command takes, and
 * `parseOptions` reads them. A flag the command would ignore is an error here,
 * before anything is read or written. */
export const parseArguments = (argv: string[]): CliArguments => {
  const [first, ...rest] = argv
  if (isHelpRequest(first)) return { command: 'help', ...parseOptions([], []) }
  if (!COMMANDS.has(first)) throw new Error(`unknown command: ${first}`)
  const command = first as CliArguments['command']
  const args = { command, ...parseOptions(rest, COMMAND_FLAGS[command]) }
  const conflict = flagConflict(args)
  if (conflict !== null) throw new Error(`${command}: ${conflict}`)
  return args
}

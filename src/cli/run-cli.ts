import { EXIT_CODE } from './exit-code.ts'
import { runSelectedCli } from './run-selected-cli.ts'

/** Keep configuration and command failures inside the CLI exit-code boundary, each
 * with its own message: one text for all of them blamed the command line for a
 * lock file that could not be written. */
export const runCli = async (argv: string[]): Promise<number> => {
  try {
    return await runSelectedCli(argv)
  } catch (error) {
    process.stderr.write(
      `${error instanceof Error ? error.message : String(error)}\n`,
    )
    return EXIT_CODE.fatalLocal
  }
}

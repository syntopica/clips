import { EXIT_CODE } from '../cli/exit-code.ts'
import type { HarvestedRun } from './harvested-run.ts'

/** Say why a sweep has nothing to classify, and return the exit code for it. */
export const emptyHarvestExitCode = (run: HarvestedRun): number => {
  if (run.alreadyTriaged > 0 && run.skipped === 0) {
    process.stdout.write('nothing new since the earlier runs\n')
    return EXIT_CODE.success
  }
  process.stderr.write(
    'nothing harvested - every requested collector came back empty\n',
  )
  return EXIT_CODE.fatalLocal
}

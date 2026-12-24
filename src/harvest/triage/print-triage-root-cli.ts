import { currentSyntopicaConfig } from '../../config/current-syntopica-config.ts'
import { triageRootPath } from './triage-root-path.ts'

// For the capture tools, which read the triage runs this engine writes.
try {
  process.stdout.write(`${triageRootPath(currentSyntopicaConfig().dataRoot)}\n`)
} catch (error) {
  process.stderr.write(
    `${error instanceof Error ? error.message : String(error)}\n`,
  )
  process.exitCode = 78
}

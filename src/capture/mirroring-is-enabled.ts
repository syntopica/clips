import { currentSyntopicaConfig } from '../config/current-syntopica-config.ts'
import { syntopicaConfigContext } from '../config/syntopica-config-context.ts'

/** Whether a clip's state may be published to the capture service: the
 * instance's `capture.mirror`, which the loader lets `CAPTURE_MIRROR` override.
 * Until 2026-12-24 only the variable was read and a missing one counted as on,
 * so an instance that had turned mirroring off was still sending its clips.
 *
 * A test run counts only a configuration the test put in scope itself. On
 * 2026-08-04 a green run of the ingest integration suite wrote a row into the
 * live inbox, because the shell exported `CAPTURE_TOKEN`; an instance found
 * through that same shell must not turn the mirror on for a test. */
export const mirroringIsEnabled = (): boolean => {
  if (
    process.env['VITEST'] !== undefined &&
    syntopicaConfigContext.getStore() === undefined
  )
    return false
  return currentSyntopicaConfig().captureMirror
}

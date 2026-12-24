import { fileURLToPath } from 'node:url'
import { InvalidSyntopicaConfigError } from './invalid-syntopica-config-error.ts'
import { mergeSyntopicaDocuments } from './merge-syntopica-documents.ts'
import { readSyntopicaJson } from './read-syntopica-json.ts'
import { readSyntopicaLayers } from './read-syntopica-layers.ts'
import { resolveSyntopicaFieldPath } from './resolve-syntopica-field-path.ts'
import { resolveSyntopicaPath } from './resolve-syntopica-path.ts'
import { syntopicaSchemaDefaults } from './syntopica-schema-defaults.ts'
import { syntopicaValueAt } from './syntopica-value-at.ts'
import { syntopicaValueOrigins } from './syntopica-value-origins.ts'

/** One path of an instance's configuration, resolved the way the engine
 * resolves it: the schema's default under the tracked file under the local one,
 * relative to the file that set it.
 *
 * Read without validating the rest of the document, because the shell jobs that
 * need it run where the brain checkout the full loader wants may be absent. */
export const configuredPath = (root: string, field: string): string => {
  const data = resolveSyntopicaPath(root)
  const layers = readSyntopicaLayers(data)
  const defaults = syntopicaSchemaDefaults(
    readSyntopicaJson(
      fileURLToPath(
        new URL('../../schema/syntopica-config.schema.json', import.meta.url),
      ),
    ),
  )
  const document = mergeSyntopicaDocuments(defaults, layers.document)
  const value = syntopicaValueAt(document, field)
  if (typeof value !== 'string' || value.trim() === '')
    throw new InvalidSyntopicaConfigError(`${field} is not a path`)
  const origins = new Map([
    ...syntopicaValueOrigins(defaults, layers.trackedDirectory),
    ...layers.origins,
  ])
  return resolveSyntopicaFieldPath(document, origins, data, field)
}

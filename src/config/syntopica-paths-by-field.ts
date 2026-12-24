import type { ResolvedSyntopicaPaths } from './resolved-syntopica-paths.ts'
import { syntopicaScalarPathFields } from './syntopica-scalar-path-fields.ts'

export function syntopicaPathsByField(
  paths: ResolvedSyntopicaPaths,
  inbox: string | null,
  boundaryDecision: string | null,
  desktopRoots: readonly string[],
): ReadonlyMap<string, readonly string[]> {
  const fields = new Map<string, readonly string[]>()
  for (const key of Object.keys(
    syntopicaScalarPathFields,
  ) as (keyof typeof syntopicaScalarPathFields)[])
    fields.set(syntopicaScalarPathFields[key], [paths[key]])
  fields.set('brain.pages', paths.pages)
  // Only when declared: an older engine schema has no node to classify it by.
  if (paths.sharedRoots.length > 0)
    fields.set('brain.shared', paths.sharedRoots)
  fields.set('projects.roots', paths.projectRoots)
  fields.set('clips.inbox', inbox === null ? [] : [inbox])
  fields.set(
    'clips.boundaryDecision',
    boundaryDecision === null ? [] : [boundaryDecision],
  )
  fields.set('sessions.desktopRoots', desktopRoots)
  return fields
}

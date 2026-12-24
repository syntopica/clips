import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { insertRelatedLink } from './insert-related-link.ts'
import { linkSourcePath } from './link-source-path.ts'
import { wikiLinkTarget } from './wiki-link-target.ts'
import type { WorkerPageWrite } from './worker-page-write.ts'

/** The writes with every new page linked from the shown page it names, or the
 * reason they cannot be.
 *
 * The engine adds the link rather than asking the model to: measured
 * 2026-09-30, the local 35B model created a page and returned nothing linking
 * to it in two runs of three, with the rule stated twice in the prompt, and the
 * validator refused both. Naming a page is a thing it does reliably; editing a
 * second page to hold one line is not.
 *
 * `link_from` must be one of `shown` - a page that exists and that the model
 * read - and a link to a page the answer also rewrites is added to that
 * rewrite, not to the file on disk it replaces. A page marked reviewed is not
 * edited even for the link; `linkSourcePath` picks another one. */
export const linkNewPages = async (
  worktree: string,
  writes: readonly WorkerPageWrite[],
  created: ReadonlySet<string>,
  shown: readonly string[],
): Promise<WorkerPageWrite[] | string> => {
  const result = writes.map((write) => ({ ...write }))
  for (const { path, link_from: named } of writes) {
    if (!created.has(path)) continue
    if (named === undefined || named === '')
      return `${path} is a new page and names no page to link it from`
    if (!shown.includes(named))
      return `${path} names ${named} to link it from, which is not a page the model was shown`
    const from = await linkSourcePath(worktree, named, shown)
    if (from === null)
      return `${path} has no page to be linked from: every page the model was shown is marked reviewed: true, so the pipeline may not edit it`
    let source = result.find((write) => write.path === from)
    if (source === undefined) {
      const content = await readFile(join(worktree, from), 'utf8').catch(
        () => null,
      )
      if (content === null) return `${from} does not exist to link ${path} from`
      source = { path: from, content }
      result.push(source)
    }
    source.content = insertRelatedLink(source.content, wikiLinkTarget(path))
  }
  return result
}

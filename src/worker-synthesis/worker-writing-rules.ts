import { CLAIM_MARKER_INSTRUCTION } from '../citations/claim-marker-instruction.ts'
import { PROTECTED_FRONTMATTER_INSTRUCTION } from '../synthesis/protected-frontmatter-instruction.ts'
import { SATURATION_INSTRUCTION } from '../synthesis/saturation-instruction.ts'
import { SUPERSESSION_INSTRUCTION } from '../synthesis/supersession-instruction.ts'
import { WIKI_REGISTER_INSTRUCTION } from '../synthesis/wiki-register-instruction.ts'
import { wikilinkRootNote } from '../synthesis/wikilink-root-note.ts'

/** The page-writing rules of the worker writing prompt: the agy prompt's rules
 * restated for a model that returns pages instead of writing files. The shared
 * instructions are the same constants, so a rule fixed there is fixed here. */
export const workerWritingRules = (
  directories: readonly string[],
  today: string,
): string => `Write or update at most three pages that durably capture what the clip teaches.

- You may change the pages shown above, or create new ones. Never name an
  existing page you were not shown.
- Pages live only under ${directories.join(', ')}. Filenames are kebab-case.md.
- Prefer updating a page shown above over creating a near-duplicate.
- Every page starts with frontmatter: title, type (project|business|person|
  topic|personal), updated (${today}), summary (single-quoted, one line, no
  wikilinks), sources (the clip url appended to the page's list).
- A page whose frontmatter contains "reviewed: true" is curated: do not return
  it at all.
- For a page shown above, return only the parts you change. Every part you leave
  out stays on the page exactly as it is, so never return the whole page. The
  parts are:
  - the frontmatter, always, complete and between its --- lines;
  - a section you change: its heading line exactly as the page has it, then the
    complete new text of that section, up to its next heading of any level. A
    subsection you do not return is kept;
  - a section you add: a new heading line and its text. To add or change a
    subsection, return its parent's heading line above it; a heading line with
    no text under it leaves that section's own text as it is;
  - the text before the first heading, only when you change it.
  Nothing can be removed or renamed this way: correct a section under the
  heading it already has.
- Body: a one-paragraph summary first, then detail sections. Cross-link with
  [[folder/name]], naming only pages in the list above or pages you create.${wikilinkRootNote()}
  English only.
${CLAIM_MARKER_INSTRUCTION}

${WIKI_REGISTER_INSTRUCTION}
- When this clip contradicts something a page already says, never silently drop
  either side. Record the disagreement in the page's frontmatter under
  contradictions: (one line, both sides named), and state as current whichever
  source ranks higher in this order: the owner's own knowledge, then a primary
  source (a repository, an official record, the thing itself), then an ordinary
  web page, then a social post. Never decide it by which is newer.
${PROTECTED_FRONTMATTER_INSTRUCTION}
${SUPERSESSION_INSTRUCTION}
${SATURATION_INSTRUCTION}
- A page you create names, in link_from, the page shown above that should link
  to it - never one that contains "reviewed: true". The link is added for you;
  you need not return that page.
- Never state a connection between the clip's subject and a wiki page, project
  or person that neither the clip nor a shown page states.`

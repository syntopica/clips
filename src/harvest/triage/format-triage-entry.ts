import { collapseWhitespace } from '../newsletter/collapse-whitespace.ts'
import { escapeMarkdownLinkText } from './escape-markdown-link-text.ts'
import type { TriagedArticle } from './triaged-article.ts'

/** One line of a triage section. Only `review` entries get a checkbox: those
 * ticks are the interface `clips harvest --promote` reads back, so a checkbox
 * anywhere else would invite a tick that nothing acts on. A tick already given
 * is kept in any section, because there it is the user overruling the model.
 *
 * The reason comes from a model that read outside text, and a line break in it
 * would add an entry to the list that nobody chose. */
export const formatTriageEntry = (article: TriagedArticle): string => {
  const unticked = article.bucket === 'review' ? '- [ ] ' : '- '
  const bullet = article.ticked === true ? '- [x] ' : unticked
  const title = escapeMarkdownLinkText(article.title)
  return `${bullet}[${title}](${article.url}) - ${collapseWhitespace(article.reason)}`
}

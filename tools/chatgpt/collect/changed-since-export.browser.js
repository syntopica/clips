/** The listed conversations the export lacks or holds an older copy of. */
export function changedSinceExport(context, summaries) {
  const exported = new Map(window.__cgExported || [])
  return summaries.filter(
    (summary) =>
      !exported.has(summary.id) ||
      context.helpers.isNewer(
        context.helpers.epochSeconds(summary.update_time),
        exported.get(summary.id),
      ),
  )
}

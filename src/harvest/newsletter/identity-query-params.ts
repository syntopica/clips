/** Hosts whose pages are named by certain query parameters and nothing else in
 * the query: on `youtube.com/watch` the rest is the position, the playlist and
 * the share link. `youtu.be` is absent on purpose - it carries the id in the
 * path. `tools/capture/identity_query.py` holds the same table. */
export const IDENTITY_QUERY_PARAMS: ReadonlyMap<string, readonly string[]> =
  new Map([
    ['youtube.com', ['v']],
    ['www.youtube.com', ['v']],
    ['m.youtube.com', ['v']],
  ])

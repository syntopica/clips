/** Every evidence file a page's citations resolve to, with the claim markers
 * that name it: `S2` for the second `sources:` entry, two when two entries
 * reach the same file. */
export type EvidenceMarkers = ReadonlyMap<string, readonly string[]>

import type { IngestFixturePaths } from './ingest-fixture-paths.ts'

/** The fixture's repositories plus the worktree a refused publish kept. */
export type RefusedPublishPaths = IngestFixturePaths & { worktree: string }

import { ingestBranchName } from './ingest-branch-name.ts'

/** Where `publishBranch` keeps a clip's reviewed commit while it rebuilds it on
 * a moved origin/main. */
export const originalBranchName = (clipId: string): string =>
  `${ingestBranchName(clipId)}-orig`

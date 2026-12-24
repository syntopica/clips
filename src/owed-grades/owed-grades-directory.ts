import { gitStatePath } from '../git/git-state-path.ts'

/** Where the grades this machine still owes are kept, one file per clip. */
export const owedGradesDirectory = async (
  brainRepository: string,
): Promise<string | null> => gitStatePath(brainRepository, 'clips-owed-grades')

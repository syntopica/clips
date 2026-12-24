import { currentBranch } from './current-branch.ts'

/** Throws unless the checkout is on main. Call it before the first write of an
 * operation that commits and then pushes main: found out only at the push, the
 * commit is already on a branch it does not belong to. */
export const requireMainBranch = async (repository: string): Promise<void> => {
  const branch = await currentBranch(repository)
  if (branch !== 'main')
    throw new Error(
      `${repository} is on ${branch}, not main; switch it to main and run this again`,
    )
}

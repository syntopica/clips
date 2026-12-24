import { dropHookGitVariables } from './drop-hook-git-variables.ts'

// Here as well as in lefthook.yml, because a suite started from any other hook
// would write its fixtures into the repository that hook belongs to.
dropHookGitVariables(process.env)

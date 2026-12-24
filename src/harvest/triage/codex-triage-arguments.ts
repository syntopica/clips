/** The argument vector of one codex classification call: read-only, no search,
 * the cheap end of the model range, and the scratch directory as its root. */
export const codexTriageArguments = (
  prompt: string,
  scratch: string,
  schemaPath: string,
  lastMessagePath: string,
): string[] => [
  'exec',
  prompt,
  '-C',
  scratch,
  '-m',
  'gpt-5.5',
  '-c',
  'model_reasoning_effort=low',
  '-s',
  'read-only',
  '--skip-git-repo-check',
  '--output-schema',
  schemaPath,
  '-o',
  lastMessagePath,
]

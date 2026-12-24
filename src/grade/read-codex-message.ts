import { readFile } from 'node:fs/promises'

/** The final message a codex run left in its file, or null when it left none.
 * codex creates the file before it has anything to say, so a blank one is a run
 * that said nothing. */
export const readCodexMessage = async (
  path: string,
): Promise<string | null> => {
  const text = await readFile(path, 'utf8').catch(() => '')
  return text.trim() === '' ? null : text
}

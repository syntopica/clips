import { gradePages } from './grade-pages.ts'

/** `clips grade`: the pass's exit status alone. */
export const grade = async (
  brainRepository: string,
  clipsRepository: string,
  pages: readonly string[],
  author: string | null,
): Promise<number> =>
  (await gradePages(brainRepository, clipsRepository, pages, author)).exit

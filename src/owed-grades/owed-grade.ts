/** What grading one clip's pages needs, kept while it has not been done:
 * the commit the pages were new against, their repository paths, and the model
 * that wrote them. */
export type OwedGrade = {
  baseSha: string
  validatedPaths: string[]
  model: string
}

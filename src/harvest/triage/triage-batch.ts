/** One request to the classifier: its text, and the article ids it carries. The
 * ids are what an answer is checked against, since a model that renumbers its
 * batch from 0 names articles another batch already settled. */
export type TriageBatch = {
  readonly text: string
  readonly ids: ReadonlySet<number>
}

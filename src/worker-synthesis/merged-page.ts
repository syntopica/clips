/** A page with the returned parts applied, or why they could not be. */
export type MergedPage =
  { readonly content: string } | { readonly refused: string }

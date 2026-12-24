/** One file of one clip, as a commit's tree lists it. */
export type ClipTreeEntry = {
  name: string
  directory: string
  file: string
  size: number
}

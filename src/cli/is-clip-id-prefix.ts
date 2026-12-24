/** Whether a `--clip` value is a clip id or a prefix long enough to name one.
 *
 * Eight characters is what `clips status` prints. Anything shorter matches by
 * capture period rather than by clip, and the empty string, which is what an
 * unset shell variable gives, matches every clip in the store. */
export const isClipIdPrefix = (value: string): boolean =>
  /^[0-9A-Z]{8,26}$/iu.test(value)

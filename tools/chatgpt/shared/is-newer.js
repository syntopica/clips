/** Whether a conversation changed after its exported copy was made. The rule
 * and the second of rounding are those of `is_newer.py`: no live time says
 * nothing changed, no exported time says nothing about the copy's age. */
export function isNewer(live, exported) {
  if (live === null || live === undefined) return false
  return exported === null || exported === undefined || live > exported + 1
}

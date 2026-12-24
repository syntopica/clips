import { AGY_QUOTA_WALL_PATTERN } from './agy-quota-wall-pattern.ts'

/** Whether an agy answer is its quota message and nothing else. Text that goes
 * on, or that only quotes the sentence, is the model's own. */
export const isOnlyAgyQuotaMessage = (response: string): boolean => {
  const text = response.trim()
  const start = AGY_QUOTA_WALL_PATTERN.exec(text)?.index
  if (start === undefined || text.includes('\n')) return false
  return /^(?:error:\s*)?$/iu.test(text.slice(0, start))
}

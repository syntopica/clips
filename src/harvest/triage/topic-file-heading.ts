import type { TriageTopicName } from './triage-topic-name.ts'

/** The first line of a topic file. It is also how a later run recognises a file
 * the harvest wrote, as opposed to one the user put in the directory. */
export const topicFileHeading = (
  topic: TriageTopicName,
  date: string,
): string => `# ${topic} - newsletter triage ${date}`

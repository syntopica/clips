/** How a grade pass ended: its exit status, and whether a page still awaits
 * its grade. */
export type GradePagesOutcome = { exit: number; unfinished: boolean }

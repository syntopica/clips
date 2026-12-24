/** How many drains may fail to reach a page before its clip is written without
 * a body. The drain runs about once a day, so this outlasts a host that is down
 * for some days and still ends for one that never answers. */
export const MAX_DRAIN_ATTEMPTS = 5

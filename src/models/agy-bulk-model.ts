/** The model for volume: every harvested title, every batch, the passes that
 * read the whole corpus.
 *
 * Hydrogen at medium effort, measured 2026-12-22 when agy stopped serving the
 * 3.x models, on four 20-item batches with known labels: two capture screens
 * and two NEW / REINFORCES reads against a reference page. Medium got 28/40
 * and 36/40 at about 30 s a batch, high 24/40 and 35/40 at twice the time or
 * more, low 27/40 and 39/40. The gaps between efforts are within noise. Carbon
 * at high effort passed five minutes on both screens, and at every effort it
 * failed or answered nothing on one of the reference reads. Gemini's quota is
 * the one that survives a full corpus, which is why bulk work goes here. */
export const AGY_BULK_MODEL = 'gemini-4-hydrogen-medium'

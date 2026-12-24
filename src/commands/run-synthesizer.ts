import { clearApprovedPublish } from '../publish/clear-approved-publish.ts'
import type { SynthesisResult } from '../synthesis/synthesis-result.ts'
import type { SynthesizeAndValidateInput } from './synthesize-and-validate-input.ts'

/** Runs the synthesizer over the clip. It reads untrusted text and may have a
 * shell, so an approval it recorded for itself is dropped however it ends. */
export const runSynthesizer = async (
  input: SynthesizeAndValidateInput,
): Promise<SynthesisResult> => {
  const { repositories, clip, worktree, synthesizer, guidance, correction } =
    input
  try {
    return await synthesizer.synthesize({
      clipDirectory: clip.directory,
      worktree,
      guidance,
      ...(correction === undefined ? {} : { correction }),
    })
  } finally {
    await clearApprovedPublish(repositories.brain, clip.metadata.clip_id)
  }
}

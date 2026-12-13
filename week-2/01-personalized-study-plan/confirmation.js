import { createHash } from 'node:crypto';
import { HttpError } from '../../shared/http.js';

// A database unique index also protects retries after process restart or across workers.
export async function confirmOnce(StudyPlan, data) {
  const confirmationKey = createHash('sha256')
    .update(
      JSON.stringify([
        data.goalId.toLowerCase(),
        data.goalVersion,
        data.previewId || data.generatedPlan,
      ]),
    )
    .digest('hex');
  const match = (existing) => {
    if (existing.generatedPlan !== data.generatedPlan)
      throw new HttpError(
        409,
        'This preview was already confirmed with different text; generate a fresh preview',
      );
    return existing;
  };
  const existing = await StudyPlan.findOne({ confirmationKey });
  if (existing) return match(existing);
  try {
    return await StudyPlan.create({
      goalId: data.goalId,
      generatedPlan: data.generatedPlan,
      source: 'ai',
      confirmationKey,
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const saved = await StudyPlan.findOne({ confirmationKey });
    if (!saved) throw error;
    return match(saved);
  }
}

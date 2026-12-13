import { generate, dataMessage } from '../../shared/ai.js';
import { reviewerPrompt } from './prompt.js';
export function draftReview(ai, rubric, submission) {
  return generate(ai, [
    { role: 'system', content: reviewerPrompt },
    dataMessage({ rubric, submission }),
  ]);
}

import { HttpError } from '../../shared/http.js';
import { generate, dataMessage } from '../../shared/ai.js';
import { plannerPrompt } from './prompt.js';
export async function previewPlan(ai, goal, now) {
  const time = budget(goal, now);
  const generatedPlan = await generate(ai, [
    { role: 'system', content: plannerPrompt },
    dataMessage({ goal, ...time }),
  ]);
  return { ...time, generatedPlan };
}
export function budget(goal, now = new Date()) {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const deadline = new Date(goal.deadline);
  const end = Date.UTC(deadline.getUTCFullYear(), deadline.getUTCMonth(), deadline.getUTCDate());
  const days = (end - today) / 86400000 + 1;
  if (!Number.isInteger(days) || days < 1 || days > 30)
    throw new HttpError(400, 'Deadline must cover 1–30 inclusive UTC calendar days');
  return { days, availableHours: Math.round(days * goal.hoursPerDay * 100) / 100 };
}

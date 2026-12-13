import { generate, dataMessage } from '../../shared/ai.js';
import { interviewerPrompt, evaluatorPrompt, rubricPrompts } from './prompts.js';
export function generateQuestions(ai, profile, questionCount, rubric = 'conceptual') {
  return generate(ai, [
    { role: 'system', content: `${interviewerPrompt}\n${rubricPrompts[rubric]}` },
    dataMessage({ profile, questionCount, rubric }),
  ]);
}
export function evaluateAnswer(ai, profile, question, answer, rubric = 'conceptual') {
  return generate(ai, [
    { role: 'system', content: `${evaluatorPrompt}\n${rubricPrompts[rubric]}` },
    dataMessage({ profile, question, answer, rubric }),
  ]);
}

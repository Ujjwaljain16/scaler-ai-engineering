import { ChatGoogle } from '@langchain/google';
import { HttpError } from './http.js';
export function createAI(env = process.env) {
  if (!env.GEMINI_API_KEY || !env.GEMINI_MODEL)
    throw new Error('Set GEMINI_API_KEY and GEMINI_MODEL in .env');
  const model = new ChatGoogle({
    apiKey: env.GEMINI_API_KEY,
    model: env.GEMINI_MODEL,
    maxRetries: 1,
  });
  return async (messages) => {
    try {
      const result = await model.invoke(messages, { signal: AbortSignal.timeout(60000) });
      const content =
        typeof result.content === 'string'
          ? result.content
          : result.content
              ?.filter((b) => b.type === 'text')
              .map((b) => b.text)
              .join('\n');
      if (!content?.trim() || content.length > 50000) throw new Error('Invalid output');
      return content.trim();
    } catch {
      throw new HttpError(502, 'Model request failed or returned invalid text');
    }
  };
}
// Apply the same output contract to injected adapters as the real provider.
export async function generate(ai, messages) {
  try {
    const output = await ai(messages);
    if (typeof output !== 'string' || !output.trim() || output.length > 50000)
      throw new Error('Invalid output');
    return output.trim();
  } catch {
    throw new HttpError(502, 'Model request failed or returned invalid text');
  }
}
export const dataMessage = (data) => ({ role: 'user', content: JSON.stringify(data) });

import { GoogleGenAI } from "@google/genai";
import { UpstreamError } from "./lib/http.js";

/**
 * Builds the reply generator around one reusable GoogleGenAI client, created once at startup, not per request.
 */
export function createReplyGenerator({
  apiKey,
  model,
  timeoutMs = Number(process.env.REQUEST_TIMEOUT_MS) || 120_000,
  client,
}) {
  const ai = client ?? new GoogleGenAI({ apiKey });

  return async function generateReply({ systemInstruction, userPrompt }) {
    let result;
    try {
      result = await ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction,
          // No temperature override: Google advises keeping the default on Gemini 3 models (lower values can loop).
          abortSignal: AbortSignal.timeout(timeoutMs),
        },
      });
    } catch (err) {
      throw new UpstreamError("The AI service could not generate a reply. Please try again.", { cause: err });
    }
    // .text is undefined when the answer was blocked or cut off before any text.
    const reply = result.text?.trim();
    if (!reply) {
      const reason = result.candidates?.[0]?.finishReason ?? "no text";
      throw new UpstreamError("The AI service returned an empty reply. Please try again.", { cause: new Error(reason) });
    }
    return reply;
  };
}

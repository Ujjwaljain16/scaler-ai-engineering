import { ChatGoogle } from "@langchain/google";

/** The one chat model the service uses, created at startup and reused for every request. */
export function createModel({ GEMINI_MODEL, GEMINI_API_KEY }) {
  return new ChatGoogle({
    model: GEMINI_MODEL,
    apiKey: GEMINI_API_KEY,
    // No temperature override: Google advises keeping the default on Gemini 3 models (lower values can loop).
    // Grading consistency comes from the explicit rubric and the score/verdict validation instead.
    responseMimeType: "application/json",
    maxRetries: 2,
  });
}

import type { Env } from "../../config/env.js";
import { logger } from "../../logger/logger.js";
import { FallbackAiService } from "./fallback-ai-service.js";
import type {
  FindingExplanationFacts,
  IAIService,
  InventoryFacts,
} from "./ai-service.js";

const GEMINI_MODEL = "gemini-2.0-flash";
const REQUEST_TIMEOUT_MS = 15_000;

export class GeminiAdapter implements IAIService {
  private readonly fallback = new FallbackAiService();

  constructor(private readonly env: Env) {}

  async generateExplanation(facts: FindingExplanationFacts): Promise<string> {
    const prompt = [
      "Explain this stored vulnerability finding in plain language.",
      "Use only these facts. Do not invent a fixed version.",
      JSON.stringify(facts),
    ].join("\n");

    return this.complete(prompt, () => this.fallback.generateExplanation(facts));
  }

  async answerQuestion(facts: InventoryFacts): Promise<string> {
    const prompt = [
      "Answer the inventory question using only the stored project findings.",
      "Do not mention projects that are absent from the payload.",
      JSON.stringify(facts),
    ].join("\n");

    return this.complete(prompt, () => this.fallback.answerQuestion(facts));
  }

  private async complete(
    prompt: string,
    fallback: () => Promise<string>,
  ): Promise<string> {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${this.env.geminiApiKey}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        },
      );

      if (!response.ok) {
        return fallback();
      }

      const payload = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = payload.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      return text || fallback();
    } catch (error) {
      logger.error({ err: error }, "Gemini explanation request failed");
      return fallback();
    }
  }
}

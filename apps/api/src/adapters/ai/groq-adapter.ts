import type { Env } from "../../config/env.js";
import { logger } from "../../logger/logger.js";
import { FallbackAiService } from "./fallback-ai-service.js";
import type {
  FindingExplanationFacts,
  IAIService,
  InventoryFacts,
} from "./ai-service.js";

const GROQ_MODEL = "llama-3.1-8b-instant";
const REQUEST_TIMEOUT_MS = 15_000;

export class GroqAdapter implements IAIService {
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
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${this.env.groqApiKey}`,
          },
          body: JSON.stringify({
            model: GROQ_MODEL,
            messages: [{ role: "user", content: prompt }],
          }),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        },
      );

      if (!response.ok) {
        return fallback();
      }

      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = payload.choices?.[0]?.message?.content?.trim();
      return text || fallback();
    } catch (error) {
      logger.error({ err: error }, "Groq explanation request failed");
      return fallback();
    }
  }
}

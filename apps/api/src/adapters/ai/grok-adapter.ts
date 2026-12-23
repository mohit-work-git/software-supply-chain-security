import type { Env } from "../../config/env.js";
import { logger } from "../../logger/logger.js";
import { FallbackAiService } from "./fallback-ai-service.js";
import type {
  FindingExplanationFacts,
  IAIService,
  InventoryFacts,
} from "./ai-service.js";

const REQUEST_TIMEOUT_MS = 20_000;

export class GrokAdapter implements IAIService {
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
      "Group findings by package and version. Do not repeat the same package version once per advisory.",
      "Do not mention projects that are absent from the payload.",
      JSON.stringify(facts),
    ].join("\n");

    return this.complete(prompt, () => this.fallback.answerQuestion(facts));
  }

  private async complete(
    prompt: string,
    fallback: () => Promise<string>,
  ): Promise<string> {
    const apiKey = this.env.grokApiKey.trim();
    if (!apiKey.startsWith("xai-")) {
      logger.error(
        "GROK_API_KEY is not an xAI key; create one at https://console.x.ai",
      );
      return fallback();
    }

    try {
      const response = await fetch(`${this.env.grokBaseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: this.env.grokModel,
          messages: [{ role: "user", content: prompt }],
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) {
        const reason = await readProviderError(response);
        logger.error(
          { status: response.status, reason },
          "Grok request failed; using stored-facts fallback",
        );
        return fallback();
      }

      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = payload.choices?.[0]?.message?.content?.trim();
      if (text) {
        return text;
      }

      logger.error("Grok returned an empty answer; using stored-facts fallback");
      return fallback();
    } catch (error) {
      logger.error({ err: error }, "Grok explanation request failed");
      return fallback();
    }
  }
}

async function readProviderError(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as {
      error?: string | { message?: string };
    };
    if (typeof payload.error === "string") {
      return payload.error;
    }
    return payload.error?.message ?? "Unknown Grok error";
  } catch {
    return "Unknown Grok error";
  }
}

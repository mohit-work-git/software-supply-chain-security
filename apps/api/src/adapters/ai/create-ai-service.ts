import type { Env } from "../../config/env.js";
import type { IAIService } from "./ai-service.js";
import { FallbackAiService } from "./fallback-ai-service.js";
import { GeminiAdapter } from "./gemini-adapter.js";
import { GrokAdapter } from "./grok-adapter.js";
import { GroqAdapter } from "./groq-adapter.js";

export function createAiService(env: Env): IAIService {
  if (env.grokApiKey) {
    return new GrokAdapter(env);
  }

  if (env.groqApiKey) {
    return new GroqAdapter(env);
  }

  if (env.geminiApiKey) {
    return new GeminiAdapter(env);
  }

  return new FallbackAiService();
}

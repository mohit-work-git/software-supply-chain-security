import type { AiQueryResponseDto } from "@sscs/shared";
import { apiRequest } from "./client";

export function askInventoryQuestion(token: string, question: string) {
  return apiRequest<AiQueryResponseDto>("/api/ai/query", {
    method: "POST",
    token,
    body: { question },
  });
}

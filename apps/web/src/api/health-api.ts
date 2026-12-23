import type { HealthResponseDto } from "@sscs/shared";
import { apiRequest } from "./client";

export function getHealth() {
  return apiRequest<HealthResponseDto>("/api/health");
}

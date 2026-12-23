import type { UpdateFindingRequestDto } from "@sscs/shared";
import { apiRequest } from "./client";
import type { FindingExplanation } from "./types";

export function updateFinding(
  token: string,
  findingId: string,
  status: UpdateFindingRequestDto["status"],
) {
  return apiRequest(`/api/findings/${findingId}`, {
    method: "PATCH",
    token,
    body: { status },
  });
}

export function explainFinding(token: string, findingId: string) {
  return apiRequest<FindingExplanation>(`/api/findings/${findingId}/explanation`, {
    token,
  });
}

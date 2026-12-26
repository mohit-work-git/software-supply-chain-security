import { AUTHENTICATED_HOME } from "@/app/config/routes";

export function readSafeReturnPath(candidate: string | null | undefined): string {
  if (!candidate) {
    return AUTHENTICATED_HOME;
  }

  if (
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\")
  ) {
    return AUTHENTICATED_HOME;
  }

  return candidate;
}

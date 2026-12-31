import { APP_ROUTES, AUTHENTICATED_HOME } from "@/app/config/routes";

const INTERNAL_ORIGIN = "https://internal.invalid";
const AUTH_ROUTES = new Set<string>([
  APP_ROUTES.login,
  APP_ROUTES.register,
  APP_ROUTES.forgotPassword,
  APP_ROUTES.resetPassword,
  APP_ROUTES.sessionExpired,
]);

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

  const url = new URL(candidate, INTERNAL_ORIGIN);
  if (url.origin !== INTERNAL_ORIGIN || AUTH_ROUTES.has(normalizePath(url.pathname))) {
    return AUTHENTICATED_HOME;
  }

  return candidate;
}

function normalizePath(pathname: string): string {
  try {
    return decodeURIComponent(pathname).toLowerCase().replace(/\/+$/, "");
  } catch {
    // Malformed percent-encoding cannot match an authentication route.
    return pathname.toLowerCase();
  }
}

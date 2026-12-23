import { timingSafeEqual } from "node:crypto";

const BEARER_PREFIX = "Bearer ";

export function isCronAuthorized(
  authorizationHeader: string | undefined,
  cronSecret: string,
): boolean {
  if (!cronSecret || !authorizationHeader?.startsWith(BEARER_PREFIX)) {
    return false;
  }

  const providedSecret = Buffer.from(authorizationHeader.slice(BEARER_PREFIX.length));
  const expectedSecret = Buffer.from(cronSecret);

  if (providedSecret.length !== expectedSecret.length) {
    return false;
  }

  return timingSafeEqual(providedSecret, expectedSecret);
}

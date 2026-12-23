type SessionExpiredListener = () => void;

let sessionExpiredListener: SessionExpiredListener | null = null;

export function isAuthenticatedUnauthorized(
  status: number,
  token?: string | null,
): boolean {
  return status === 401 && Boolean(token);
}

export function setSessionExpiredListener(
  listener: SessionExpiredListener | null,
): void {
  sessionExpiredListener = listener;
}

export function notifySessionExpired(): void {
  sessionExpiredListener?.();
}

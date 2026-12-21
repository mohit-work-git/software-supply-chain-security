import { randomBytes } from "node:crypto";

const INVITE_KEY_BYTES = 16;
export const INVITE_KEY_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function createInviteKey(): string {
  return randomBytes(INVITE_KEY_BYTES).toString("hex");
}

export function inviteKeyExpiry(now: Date): Date {
  return new Date(now.getTime() + INVITE_KEY_TTL_MS);
}

export function isInviteKeyExpired(expiresAt: Date | null, now: Date): boolean {
  return expiresAt === null || expiresAt.getTime() <= now.getTime();
}

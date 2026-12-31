import { randomBytes } from "node:crypto";
import { INVITE_KEY_BYTES, INVITE_KEY_TTL_MS } from "../constants/index.js";

export function createInviteKey(): string {
  return randomBytes(INVITE_KEY_BYTES).toString("hex");
}

export function inviteKeyExpiry(now: Date): Date {
  return new Date(now.getTime() + INVITE_KEY_TTL_MS);
}

export function isInviteKeyExpired(expiresAt: Date | null, now: Date): boolean {
  return expiresAt === null || expiresAt.getTime() <= now.getTime();
}

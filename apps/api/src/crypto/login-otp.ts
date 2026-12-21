import { randomInt } from "node:crypto";

export const LOGIN_OTP_LENGTH = 6;
export const LOGIN_OTP_TTL_MS = 10 * 60 * 1000;
export const MAX_LOGIN_OTP_ATTEMPTS = 5;

const LOGIN_OTP_MIN = 0;
const LOGIN_OTP_MAX = 1_000_000;

export function createLoginOtp(): string {
  return String(randomInt(LOGIN_OTP_MIN, LOGIN_OTP_MAX)).padStart(
    LOGIN_OTP_LENGTH,
    "0",
  );
}

export function loginOtpExpiry(now: Date): Date {
  return new Date(now.getTime() + LOGIN_OTP_TTL_MS);
}

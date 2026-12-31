import { randomInt } from "node:crypto";
import { OTP_LENGTH, OTP_MAX, OTP_MIN, OTP_TTL_MS } from "../constants/index.js";

export function createLoginOtp(): string {
  return String(randomInt(OTP_MIN, OTP_MAX)).padStart(OTP_LENGTH, "0");
}

export function loginOtpExpiry(now: Date): Date {
  return new Date(now.getTime() + OTP_TTL_MS);
}

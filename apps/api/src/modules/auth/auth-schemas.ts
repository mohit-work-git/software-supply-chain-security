import { z } from "zod";
import { MIN_PASSWORD_LENGTH } from "../../constants/index.js";
import { AUTH_VALIDATION } from "./auth-constants.js";

const emailSchema = z
  .string()
  .trim()
  .email(AUTH_VALIDATION.EMAIL_INVALID)
  .transform((value) => value.toLowerCase());

export const registerSchema = z.object({
  name: z.string().trim().min(1, AUTH_VALIDATION.NAME_REQUIRED),
  email: emailSchema,
  password: z.string().min(MIN_PASSWORD_LENGTH, AUTH_VALIDATION.PASSWORD_TOO_SHORT),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, AUTH_VALIDATION.PASSWORD_REQUIRED),
});

export const loginOtpSchema = z.object({
  email: emailSchema,
  otp: z.string().trim().regex(/^\d{6}$/, AUTH_VALIDATION.OTP_FORMAT),
});

export const passwordResetRequestSchema = z.object({
  email: emailSchema,
});

export const passwordResetSchema = z.object({
  email: emailSchema,
  otp: z.string().trim().regex(/^\d{6}$/, AUTH_VALIDATION.OTP_FORMAT),
  password: z.string().min(MIN_PASSWORD_LENGTH, AUTH_VALIDATION.PASSWORD_TOO_SHORT),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, AUTH_VALIDATION.PASSWORD_REQUIRED),
});

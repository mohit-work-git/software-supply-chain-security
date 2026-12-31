import { MAX_NAME_LENGTH, MAX_PASSWORD_BYTES, NAME_TOO_LONG, PASSWORD_TOO_LONG } from "@sscs/shared";
import { z } from "zod";
import { MIN_PASSWORD_LENGTH } from "../../constants/index.js";
import { postgresSafeString } from "../../http/string-schemas.js";
import { AUTH_VALIDATION } from "./auth-constants.js";

const emailSchema = z
  .string()
  .trim()
  .email(AUTH_VALIDATION.EMAIL_INVALID)
  .transform((value) => value.toLowerCase());

const passwordLimit = (password: string) => Buffer.byteLength(password, "utf8") <= MAX_PASSWORD_BYTES;
const newPasswordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, AUTH_VALIDATION.PASSWORD_TOO_SHORT)
  .refine(passwordLimit, PASSWORD_TOO_LONG);
const existingPasswordSchema = z
  .string()
  .min(1, AUTH_VALIDATION.PASSWORD_REQUIRED)
  .refine(passwordLimit, PASSWORD_TOO_LONG);

export const registerSchema = z.object({
  name: postgresSafeString(
    z.string().trim().min(1, AUTH_VALIDATION.NAME_REQUIRED).max(MAX_NAME_LENGTH, NAME_TOO_LONG),
  ),
  email: emailSchema,
  password: newPasswordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: existingPasswordSchema,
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
  password: newPasswordSchema,
});

export const deleteAccountSchema = z.object({
  password: existingPasswordSchema,
});

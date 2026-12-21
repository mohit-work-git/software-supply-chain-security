import { z } from "zod";

const MIN_PASSWORD_LENGTH = 8;

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().trim().email("Email is invalid").transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Email is invalid").transform((value) => value.toLowerCase()),
  password: z.string().min(1, "Password is required"),
});

export const loginOtpSchema = z.object({
  email: z.string().trim().email("Email is invalid").transform((value) => value.toLowerCase()),
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be a 6-digit code"),
});

export const passwordResetRequestSchema = z.object({
  email: z.string().trim().email("Email is invalid").transform((value) => value.toLowerCase()),
});

export const passwordResetSchema = z.object({
  email: z.string().trim().email("Email is invalid").transform((value) => value.toLowerCase()),
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be a 6-digit code"),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`),
});

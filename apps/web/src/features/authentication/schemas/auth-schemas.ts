import { z } from "zod";
import { MIN_PASSWORD_LENGTH, OTP_LENGTH } from "@/app/config/constants";
import { AUTH_VALIDATION } from "@/app/config/strings";

export { AUTH_VALIDATION };

const emailSchema = z
  .string()
  .trim()
  .min(1, AUTH_VALIDATION.EMAIL_REQUIRED)
  .email(AUTH_VALIDATION.EMAIL_INVALID)
  .transform((value) => value.toLowerCase());

const otpSchema = z
  .string()
  .trim()
  .regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), AUTH_VALIDATION.OTP_FORMAT);

export const loginCredentialsSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, AUTH_VALIDATION.PASSWORD_REQUIRED),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1, AUTH_VALIDATION.NAME_REQUIRED),
  email: emailSchema,
  password: z.string().min(MIN_PASSWORD_LENGTH, AUTH_VALIDATION.PASSWORD_TOO_SHORT),
});

export const otpVerificationSchema = z.object({
  otp: otpSchema,
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    email: emailSchema,
    otp: otpSchema,
    password: z.string().min(MIN_PASSWORD_LENGTH, AUTH_VALIDATION.PASSWORD_TOO_SHORT),
    confirmPassword: z.string().min(1, AUTH_VALIDATION.PASSWORD_REQUIRED),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: AUTH_VALIDATION.PASSWORD_MISMATCH,
    path: ["confirmPassword"],
  });

export const deleteAccountSchema = z.object({
  password: z.string().min(1, AUTH_VALIDATION.PASSWORD_REQUIRED),
});

export type LoginCredentialsValues = z.infer<typeof loginCredentialsSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type OtpVerificationValues = z.infer<typeof otpVerificationSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
export type DeleteAccountValues = z.infer<typeof deleteAccountSchema>;

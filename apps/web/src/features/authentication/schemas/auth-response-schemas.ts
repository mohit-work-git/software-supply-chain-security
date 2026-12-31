import { z } from "zod";

export const challengeResponseSchema = z.object({
  requiresOtp: z.literal(true),
  message: z.string(),
});

export const loginResponseSchema = z.object({
  token: z.string().min(1),
});

export const messageResponseSchema = z.object({
  message: z.string(),
});

export const userProfileSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  email: z.string().email(),
  createdAt: z.string(),
});

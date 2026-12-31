import { z } from "zod";
import { API_TIMEOUT_MS } from "./constants";
import { ERROR_STRINGS } from "./strings";

const envSchema = z.object({
  VITE_API_BASE_URL: z
    .string()
    .trim()
    .optional()
    .transform((value) => value ?? "")
    .refine(
      (value) => value === "" || URL.canParse(value),
      ERROR_STRINGS.invalidApiBaseUrl,
    ),
});

const parsedEnv = envSchema.safeParse(import.meta.env);

if (!parsedEnv.success) {
  throw new Error(ERROR_STRINGS.invalidEnvironment);
}

export const env = {
  apiBaseUrl: parsedEnv.data.VITE_API_BASE_URL.replace(/\/$/, ""),
  apiTimeoutMs: API_TIMEOUT_MS,
} as const;

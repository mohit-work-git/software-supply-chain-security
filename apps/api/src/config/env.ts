import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { config, parse } from "dotenv";
import { z } from "zod";
import { DEFAULT_GEMINI_MODEL, GEMINI_MODEL_PATTERN } from "../adapters/gemini/gemini-constants.js";
import {
  DEFAULT_BCRYPT_ROUNDS,
  DEFAULT_CORS_ORIGIN,
  DEFAULT_JWT_EXPIRES_IN,
  DEFAULT_LOG_LEVEL,
  DEFAULT_NPM_REGISTRY_URL,
  DEFAULT_OSV_BASE_URL,
  DEFAULT_PORT,
  DEFAULT_RESCAN_INTERVAL_HOURS,
  DEFAULT_SMTP_PORT,
  MAX_BCRYPT_ROUNDS,
  MIN_BCRYPT_ROUNDS,
  MIN_INVITE_SECRET_LENGTH,
  MIN_JWT_SECRET_LENGTH,
} from "../constants/index.js";

config();
fillBlankEnvFromFile(resolve(process.cwd(), ".env"));

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(DEFAULT_PORT),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(MIN_JWT_SECRET_LENGTH),
  INVITE_SECRET: z.string().min(MIN_INVITE_SECRET_LENGTH),
  JWT_EXPIRES_IN: z.string().default(DEFAULT_JWT_EXPIRES_IN),
  BCRYPT_ROUNDS: z.coerce
    .number()
    .int()
    .min(MIN_BCRYPT_ROUNDS)
    .max(MAX_BCRYPT_ROUNDS)
    .default(DEFAULT_BCRYPT_ROUNDS),
  DEFAULT_RESCAN_INTERVAL_HOURS: z.coerce
    .number()
    .positive()
    .default(DEFAULT_RESCAN_INTERVAL_HOURS),
  OSV_BASE_URL: z.string().url().default(DEFAULT_OSV_BASE_URL),
  NPM_REGISTRY_URL: z.string().url().default(DEFAULT_NPM_REGISTRY_URL),
  LOG_LEVEL: z.string().default(DEFAULT_LOG_LEVEL),
  CORS_ORIGIN: z.string().min(1).default(DEFAULT_CORS_ORIGIN),
  SMTP_HOST: z.string().optional().default(""),
  SMTP_PORT: z.coerce.number().int().positive().default(DEFAULT_SMTP_PORT),
  SMTP_USER: z.string().optional().default(""),
  SMTP_PASS: z.string().optional().default(""),
  SMTP_FROM: z.string().optional().default(""),
  CRON_SECRET: z.string().optional().default(""),
  GEMINI_API_KEY: z.string().trim().optional().default(""),
  GEMINI_MODEL: z.string().trim().regex(GEMINI_MODEL_PATTERN).default(DEFAULT_GEMINI_MODEL),
});

export type Env = {
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  inviteSecret: string;
  jwtExpiresIn: string;
  bcryptRounds: number;
  rescanIntervalHours: number;
  osvBaseUrl: string;
  npmRegistryUrl: string;
  logLevel: string;
  corsOrigin: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  smtpFrom: string;
  cronSecret: string;
  geminiApiKey: string;
  geminiModel: string;
};

export function fillBlankEnvFromFileValues(
  current: NodeJS.ProcessEnv,
  fileValues: Record<string, string>,
): void {
  for (const [key, value] of Object.entries(fileValues)) {
    if (!current[key]) {
      current[key] = value;
    }
  }
}

function fillBlankEnvFromFile(path: string): void {
  try {
    fillBlankEnvFromFileValues(process.env, parse(readFileSync(path)));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment: ${details}`);
  }

  return {
    port: parsed.data.PORT,
    databaseUrl: parsed.data.DATABASE_URL,
    jwtSecret: parsed.data.JWT_SECRET,
    inviteSecret: parsed.data.INVITE_SECRET,
    jwtExpiresIn: parsed.data.JWT_EXPIRES_IN,
    bcryptRounds: parsed.data.BCRYPT_ROUNDS,
    rescanIntervalHours: parsed.data.DEFAULT_RESCAN_INTERVAL_HOURS,
    osvBaseUrl: parsed.data.OSV_BASE_URL,
    npmRegistryUrl: parsed.data.NPM_REGISTRY_URL,
    logLevel: parsed.data.LOG_LEVEL,
    corsOrigin: parsed.data.CORS_ORIGIN,
    smtpHost: parsed.data.SMTP_HOST,
    smtpPort: parsed.data.SMTP_PORT,
    smtpUser: parsed.data.SMTP_USER,
    smtpPass: parsed.data.SMTP_PASS,
    smtpFrom: parsed.data.SMTP_FROM,
    cronSecret: parsed.data.CRON_SECRET,
    geminiApiKey: parsed.data.GEMINI_API_KEY,
    geminiModel: parsed.data.GEMINI_MODEL,
  };
}

export const env = loadEnv();

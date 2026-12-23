import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { config, parse } from "dotenv";
import { z } from "zod";

config();
fillBlankEnvFromFile(resolve(process.cwd(), ".env"));

const DEFAULT_PORT = 3001;
const DEFAULT_BCRYPT_ROUNDS = 12;
const DEFAULT_RESCAN_INTERVAL_HOURS = 6;
const MIN_JWT_SECRET_LENGTH = 16;
const MIN_BCRYPT_ROUNDS = 10;
const MAX_BCRYPT_ROUNDS = 15;

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(DEFAULT_PORT),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(MIN_JWT_SECRET_LENGTH),
  JWT_EXPIRES_IN: z.string().default("7d"),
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
  OSV_BASE_URL: z.string().url().default("https://api.osv.dev"),
  NPM_REGISTRY_URL: z.string().url().default("https://registry.npmjs.org"),
  LOG_LEVEL: z.string().default("info"),
  GEMINI_API_KEY: z.string().optional().default(""),
  GROQ_API_KEY: z.string().optional().default(""),
  GROK_API_KEY: z.string().optional().default(""),
  GROK_BASE_URL: z.string().url().default("https://api.x.ai/v1"),
  GROK_MODEL: z.string().min(1).default("grok-3-mini"),
  SMTP_HOST: z.string().optional().default(""),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(""),
  SMTP_PASS: z.string().optional().default(""),
  SMTP_FROM: z.string().optional().default(""),
  CRON_SECRET: z.string().optional().default(""),
});

export type Env = {
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptRounds: number;
  rescanIntervalHours: number;
  osvBaseUrl: string;
  npmRegistryUrl: string;
  logLevel: string;
  geminiApiKey: string;
  groqApiKey: string;
  grokApiKey: string;
  grokBaseUrl: string;
  grokModel: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  smtpFrom: string;
  cronSecret: string;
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
    jwtExpiresIn: parsed.data.JWT_EXPIRES_IN,
    bcryptRounds: parsed.data.BCRYPT_ROUNDS,
    rescanIntervalHours: parsed.data.DEFAULT_RESCAN_INTERVAL_HOURS,
    osvBaseUrl: parsed.data.OSV_BASE_URL,
    npmRegistryUrl: parsed.data.NPM_REGISTRY_URL,
    logLevel: parsed.data.LOG_LEVEL,
    geminiApiKey: parsed.data.GEMINI_API_KEY,
    groqApiKey: parsed.data.GROQ_API_KEY,
    grokApiKey: parsed.data.GROK_API_KEY.trim(),
    grokBaseUrl: parsed.data.GROK_BASE_URL,
    grokModel: parsed.data.GROK_MODEL,
    smtpHost: parsed.data.SMTP_HOST,
    smtpPort: parsed.data.SMTP_PORT,
    smtpUser: parsed.data.SMTP_USER,
    smtpPass: parsed.data.SMTP_PASS,
    smtpFrom: parsed.data.SMTP_FROM,
    cronSecret: parsed.data.CRON_SECRET,
  };
}

export const env = loadEnv();

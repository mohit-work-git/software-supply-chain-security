import pino from "pino";
import { env } from "../config/env.js";

const REDACTED_PATHS = [
  "req.headers.authorization",
  "password",
  "passwordHash",
  "token",
  "otp",
  "codeHash",
];

export const logger = pino({
  level: process.env.NODE_ENV === "test" ? "silent" : env.logLevel,
  redact: {
    paths: REDACTED_PATHS,
    censor: "[redacted]",
  },
});

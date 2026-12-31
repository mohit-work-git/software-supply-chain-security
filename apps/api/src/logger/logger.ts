import pino from "pino";
import { env } from "../config/env.js";
import { TEST_NODE_ENV } from "../constants/index.js";

const REDACTED_PATHS = [
  "req.headers.authorization",
  "password",
  "passwordHash",
  "token",
  "otp",
  "codeHash",
  "inviteKey",
  "body",
  "req.body.password",
  "req.body.otp",
  "req.body.inviteKey",
];

export const logger = pino({
  level: process.env.NODE_ENV === TEST_NODE_ENV ? "silent" : env.logLevel,
  redact: {
    paths: REDACTED_PATHS,
    censor: "[redacted]",
  },
});

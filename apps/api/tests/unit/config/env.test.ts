import assert from "node:assert/strict";
import test from "node:test";
import { loadEnv } from "../../../src/config/env.js";

test("loadEnv rejects a short JWT secret", () => {
  assert.throws(() =>
    loadEnv({
      DATABASE_URL: "postgresql://localhost:5432/sscs",
      JWT_SECRET: "short",
      INVITE_SECRET: "1234567890abcdef",
    }),
  );
});

test("loadEnv accepts a complete configuration", () => {
  const env = loadEnv({
    DATABASE_URL: "postgresql://localhost:5432/sscs",
    JWT_SECRET: "1234567890abcdef",
    INVITE_SECRET: "abcdef1234567890",
    CORS_ORIGIN: "http://localhost:5173",
  });
  assert.equal(env.corsOrigin, "http://localhost:5173");
});

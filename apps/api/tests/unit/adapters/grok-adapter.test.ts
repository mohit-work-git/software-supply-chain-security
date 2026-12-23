import assert from "node:assert/strict";
import test from "node:test";
import { GrokAdapter } from "../../../src/adapters/ai/grok-adapter.js";
import type { Env } from "../../../src/config/env.js";

const ENV: Env = {
  port: 3001,
  databaseUrl: "postgresql://example",
  jwtSecret: "1234567890123456",
  jwtExpiresIn: "7d",
  bcryptRounds: 12,
  rescanIntervalHours: 6,
  osvBaseUrl: "https://api.osv.dev",
  npmRegistryUrl: "https://registry.npmjs.org",
  logLevel: "silent",
  geminiApiKey: "",
  groqApiKey: "",
  grokApiKey: "not-an-xai-key",
  grokBaseUrl: "https://api.x.ai/v1",
  grokModel: "grok-3-mini",
  smtpHost: "",
  smtpPort: 587,
  smtpUser: "",
  smtpPass: "",
  smtpFrom: "",
  cronSecret: "",
};

test("inventory chat still returns stored findings when Grok cannot be used", async () => {
  const adapter = new GrokAdapter(ENV);

  const answer = await adapter.answerQuestion({
    question: "Which packages have open findings?",
    projects: [
      {
        name: "testing app",
        openFindings: [
          {
            packageName: "lodash",
            installedVersion: "4.17.21",
            osvId: "GHSA-r5fr-rjxr-66jc",
            summary: "Code injection",
          },
        ],
      },
    ],
  });

  assert.equal(answer.includes("Grok did not answer"), false);
  assert.match(answer, /lodash 4\.17\.21/);
});

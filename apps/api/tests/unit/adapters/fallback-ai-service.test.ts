import assert from "node:assert/strict";
import test from "node:test";
import { FallbackAiService } from "../../../src/adapters/ai/fallback-ai-service.js";

test("inventory answers group repeated package versions under one heading", async () => {
  const service = new FallbackAiService();

  const answer = await service.answerQuestion({
    question: "give me list of vulnerabilities in my project",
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
          {
            packageName: "lodash",
            installedVersion: "4.17.21",
            osvId: "GHSA-xxjr-mmjv-4gpg",
            summary: "Prototype pollution",
          },
        ],
      },
    ],
  });

  assert.equal(answer.includes("lodash 4.17.21, lodash 4.17.21"), false);
  assert.match(answer, /testing app/);
  assert.match(answer, /lodash 4\.17\.21/);
  assert.match(answer, /GHSA-r5fr-rjxr-66jc/);
  assert.match(answer, /GHSA-xxjr-mmjv-4gpg/);
});

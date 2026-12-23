import assert from "node:assert/strict";
import test from "node:test";
import { startTestServer } from "../helpers/http.js";

test("rejects a rescan request without the cron secret", async () => {
  const server = await startTestServer();

  try {
    const response = await fetch(`${server.baseUrl}/api/jobs/rescan`);
    const payload = (await response.json()) as { error: { code: string } };

    assert.equal(response.status, 401);
    assert.equal(payload.error.code, "UNAUTHORIZED");
  } finally {
    await server.close();
  }
});

test("rejects a rescan request with the wrong cron secret", async () => {
  const server = await startTestServer();

  try {
    const response = await fetch(`${server.baseUrl}/api/jobs/rescan`, {
      headers: { authorization: "Bearer wrong-cron-secret" },
    });
    const payload = (await response.json()) as { error: { code: string } };

    assert.equal(response.status, 401);
    assert.equal(payload.error.code, "UNAUTHORIZED");
  } finally {
    await server.close();
  }
});

import assert from "node:assert/strict";
import test from "node:test";
import { startTestServer } from "../helpers/http.js";

test("health reports API and database status", async () => {
  const server = await startTestServer();
  try {
    const response = await fetch(`${server.baseUrl}/api/health`);
    const body = (await response.json()) as { status: string; database: string };
    assert.equal(response.status, 200);
    assert.equal(body.status, "ok");
    assert.equal(body.database, "up");
  } finally {
    await server.close();
  }
});

import assert from "node:assert/strict";
import test from "node:test";
import { jsonAuth, registerWithOtp, startTestServer } from "../helpers/http.js";

test("cron rescan requires the secret and skips archived projects", async () => {
  const email = `cron-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    const token = await registerWithOtp(server.baseUrl, server.emails, "Owner", email, "Password123");
    const createResponse = await fetch(`${server.baseUrl}/api/projects`, {
      method: "POST",
      headers: jsonAuth(token),
      body: JSON.stringify({
        name: `cron-${Date.now()}`,
        contributorPackagePermission: "CAN_MODIFY",
      }),
    });
    const project = (await createResponse.json()) as { id: string };

    const unauthorized = await fetch(`${server.baseUrl}/api/jobs/rescan`);
    assert.equal(unauthorized.status, 401);

    const authorized = await fetch(`${server.baseUrl}/api/jobs/rescan`, {
      headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
    });
    assert.equal(authorized.status, 200);

    const scansAfter = (await (
      await fetch(`${server.baseUrl}/api/projects/${project.id}/scans`, {
        headers: { authorization: `Bearer ${token}` },
      })
    ).json()) as { items: unknown[] };
    assert.ok(scansAfter.items.length >= 1);

    const archived = await fetch(`${server.baseUrl}/api/projects/${project.id}/archive`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(archived.status, 200);
    const scansAfterArchive = (await (
      await fetch(`${server.baseUrl}/api/projects/${project.id}/scans`, {
        headers: { authorization: `Bearer ${token}` },
      })
    ).json()) as { items: unknown[] };
    const scansBeforeSkip = scansAfterArchive.items.length;
    const unauthorizedPost = await fetch(`${server.baseUrl}/api/jobs/rescan`, { method: "POST" });
    assert.equal(unauthorizedPost.status, 401);
    const authorizedPost = await fetch(`${server.baseUrl}/api/jobs/rescan`, {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
    });
    assert.equal(authorizedPost.status, 200);
    const scansAfterSkip = (await (
      await fetch(`${server.baseUrl}/api/projects/${project.id}/scans`, {
        headers: { authorization: `Bearer ${token}` },
      })
    ).json()) as { items: unknown[] };
    assert.equal(scansAfterSkip.items.length, scansBeforeSkip);
  } finally {
    await server.close();
  }
});

import assert from "node:assert/strict";
import test from "node:test";
import { jsonAuth, registerWithOtp, startTestServer } from "../helpers/http.js";

test("project list returns a page envelope and honors limit", async () => {
  const email = `page-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    const token = await registerWithOtp(server.baseUrl, server.emails, "Owner", email, "Password123");
    for (const suffix of ["a", "b"]) {
      const createResponse = await fetch(`${server.baseUrl}/api/projects`, {
        method: "POST",
        headers: jsonAuth(token),
        body: JSON.stringify({
          name: `page-${suffix}-${Date.now()}`,
          contributorPackagePermission: "CANNOT_MODIFY",
        }),
      });
      assert.equal(createResponse.status, 201);
    }

    const firstPage = (await (
      await fetch(`${server.baseUrl}/api/projects?page=1&limit=1`, {
        headers: { authorization: `Bearer ${token}` },
      })
    ).json()) as { items: unknown[]; page: number; limit: number; total: number };

    assert.equal(firstPage.page, 1);
    assert.equal(firstPage.limit, 1);
    assert.equal(firstPage.items.length, 1);
    assert.equal(firstPage.total, 2);

    const invalidLimit = await fetch(`${server.baseUrl}/api/projects?limit=101`, {
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(invalidLimit.status, 400);
  } finally {
    await server.close();
  }
});

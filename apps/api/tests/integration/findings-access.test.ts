import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { FakeVulnerabilitySource, lodashAdvisory } from "../helpers/in-memory-registry-and-osv.js";
import { jsonAuth, registerWithOtp, startTestServer } from "../helpers/http.js";

test("contributor cannot update a finding", async () => {
  const ownerEmail = `find-owner-${Date.now()}@test.com`;
  const contributorEmail = `find-contrib-${Date.now()}@test.com`;
  const server = await startTestServer({
    vulnerabilitySource: new FakeVulnerabilitySource({ lodash: [lodashAdvisory()] }),
  });
  const fixturesDir = path.join(process.cwd(), "tests/fixtures/manifests");
  const packageJson = JSON.parse(await readFile(path.join(fixturesDir, "package.json"), "utf8"));
  const packageLock = JSON.parse(await readFile(path.join(fixturesDir, "package-lock.json"), "utf8"));

  try {
    const ownerToken = await registerWithOtp(
      server.baseUrl,
      server.emails,
      "Owner",
      ownerEmail,
      "Password123",
    );
    const contributorToken = await registerWithOtp(
      server.baseUrl,
      server.emails,
      "Contributor",
      contributorEmail,
      "Password123",
    );

    const imported = (await (
      await fetch(`${server.baseUrl}/api/projects/import`, {
        method: "POST",
        headers: jsonAuth(ownerToken),
        body: JSON.stringify({ name: `findings-${Date.now()}`, packageJson, packageLock }),
      })
    ).json()) as { projectId: string };

    await fetch(`${server.baseUrl}/api/projects/${imported.projectId}/contributors`, {
      method: "POST",
      headers: jsonAuth(ownerToken),
      body: JSON.stringify({ email: contributorEmail }),
    });

    const findings = (await (
      await fetch(`${server.baseUrl}/api/projects/${imported.projectId}/findings`, {
        headers: { authorization: `Bearer ${contributorToken}` },
      })
    ).json()) as { items: Array<{ id: string }> };

    const updateResponse = await fetch(`${server.baseUrl}/api/findings/${findings.items[0]?.id}`, {
      method: "PATCH",
      headers: jsonAuth(contributorToken),
      body: JSON.stringify({ status: "FIXED" }),
    });
    assert.equal(updateResponse.status, 403);
  } finally {
    await server.close();
  }
});

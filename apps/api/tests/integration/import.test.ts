import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { jsonAuth, registerWithOtp, startTestServer } from "../helpers/http.js";

const fixturesDir = path.join(process.cwd(), "tests/fixtures/manifests");

test("import stores lockfile versions as resolved dependencies", async () => {
  const email = `import-${Date.now()}@test.com`;
  const server = await startTestServer();
  const packageJson = JSON.parse(await readFile(path.join(fixturesDir, "package.json"), "utf8"));
  const packageLock = JSON.parse(await readFile(path.join(fixturesDir, "package-lock.json"), "utf8"));

  try {
    const token = await registerWithOtp(server.baseUrl, server.emails, "Owner", email, "Password123");
    const importResponse = await fetch(`${server.baseUrl}/api/projects/import`, {
      method: "POST",
      headers: jsonAuth(token),
      body: JSON.stringify({
        name: `payments-${Date.now()}`,
        packageJson,
        packageLock,
      }),
    });
    const imported = (await importResponse.json()) as {
      projectId: string;
      imported: number;
      resolved: number;
    };
    assert.equal(importResponse.status, 201);
    assert.equal(imported.imported, 2);
    assert.equal(imported.resolved, 2);

    const dependenciesResponse = await fetch(
      `${server.baseUrl}/api/projects/${imported.projectId}/dependencies`,
      { headers: { authorization: `Bearer ${token}` } },
    );
    const dependencies = (await dependenciesResponse.json()) as Array<{
      packageName: string;
      resolvedVersion: string;
      source: string;
    }>;
    const lodash = dependencies.find((dependency) => dependency.packageName === "lodash");
    assert.equal(lodash?.resolvedVersion, "4.17.21");
    assert.equal(lodash?.source, "LOCKFILE");

    const reimport = await fetch(`${server.baseUrl}/api/projects/import`, {
      method: "POST",
      headers: jsonAuth(token),
      body: JSON.stringify({
        name: (await (await fetch(`${server.baseUrl}/api/projects/${imported.projectId}`, {
          headers: { authorization: `Bearer ${token}` },
        })).json() as { name: string }).name,
        packageJson,
        packageLock,
      }),
    });
    assert.equal(reimport.status, 201);
  } finally {
    await server.close();
  }
});

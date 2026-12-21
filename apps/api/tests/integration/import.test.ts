import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { prisma } from "../../src/db/prisma.js";
import { loginWithOtp, startTestServer } from "../helpers/http.js";

test("import stores direct dependencies with lockfile versions", async () => {
  const email = `owner-${Date.now()}@test.com`;
  const server = await startTestServer();
  const fixturesDir = path.join(process.cwd(), "tests/fixtures/manifests");
  const packageJson = JSON.parse(
    await readFile(path.join(fixturesDir, "package.json"), "utf8"),
  ) as Record<string, unknown>;
  const packageLock = JSON.parse(
    await readFile(path.join(fixturesDir, "package-lock.json"), "utf8"),
  ) as Record<string, unknown>;

  try {
    await fetch(`${server.baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Owner",
        email,
        password: "Password123",
      }),
    });

    const token = await loginWithOtp(
      server.baseUrl,
      server.emails,
      email,
      "Password123",
    );

    const importResponse = await fetch(`${server.baseUrl}/api/projects/import`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: `payments-service-${Date.now()}`,
        packageJson,
        packageLock,
      }),
    });
    const importBody = (await importResponse.json()) as {
      projectId: string;
      imported: number;
      resolved: number;
      unresolved: number;
      scanId: string;
    };

    assert.equal(importResponse.status, 201);
    assert.equal(importBody.imported, 2);
    assert.equal(importBody.resolved, 2);
    assert.equal(importBody.unresolved, 0);
    assert.ok(importBody.scanId);

    const dependenciesResponse = await fetch(
      `${server.baseUrl}/api/projects/${importBody.projectId}/dependencies`,
      { headers: { authorization: `Bearer ${token}` } },
    );
    const dependencies = (await dependenciesResponse.json()) as Array<{
      packageName: string;
      scope: string;
      resolvedVersion: string;
      source: string;
    }>;

    assert.equal(dependenciesResponse.status, 200);
    assert.equal(dependencies.length, 2);

    const byName = Object.fromEntries(
      dependencies.map((dependency) => [dependency.packageName, dependency]),
    );

    assert.equal(byName.lodash.scope, "PROD");
    assert.equal(byName.lodash.resolvedVersion, "4.17.21");
    assert.equal(byName.lodash.source, "LOCKFILE");
    assert.equal(byName.typescript.scope, "DEV");
    assert.equal(byName.typescript.resolvedVersion, "5.8.3");
    assert.equal(byName.typescript.source, "LOCKFILE");

    const findingsResponse = await fetch(
      `${server.baseUrl}/api/projects/${importBody.projectId}/findings`,
      { headers: { authorization: `Bearer ${token}` } },
    );
    const findings = (await findingsResponse.json()) as unknown[];

    assert.equal(findingsResponse.status, 200);
    assert.ok(Array.isArray(findings));
    if (findings.length > 0) {
      assert.ok(
        server.emails.messages.some(
          (message) =>
            message.toEmail === email && message.title.includes("advisory"),
        ),
      );
    }
  } finally {
    await server.close();
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      await prisma.project.deleteMany({ where: { ownerId: user.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }
  }
});

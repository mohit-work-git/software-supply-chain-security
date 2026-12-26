import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import {
  FakeVulnerabilitySource,
  lodashAdvisory,
} from "../helpers/in-memory-registry-and-osv.js";
import { found, missing } from "../../src/repositories/lookup.js";
import { jsonAuth, registerWithOtp, startTestServer } from "../helpers/http.js";

const fixturesDir = path.join(process.cwd(), "tests/fixtures/manifests");

test("import stores lockfile versions and creates findings", async () => {
  const email = `import-${Date.now()}@test.com`;
  const server = await startTestServer({
    vulnerabilitySource: new FakeVulnerabilitySource({ lodash: [lodashAdvisory()] }),
  });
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
      scanId: string;
    };
    assert.equal(importResponse.status, 201);
    assert.equal(imported.imported, 2);
    assert.equal(imported.resolved, 2);
    assert.ok(imported.scanId);

    const dependenciesResponse = await fetch(
      `${server.baseUrl}/api/projects/${imported.projectId}/dependencies`,
      { headers: { authorization: `Bearer ${token}` } },
    );
    const dependencies = (await dependenciesResponse.json()) as {
      items: Array<{
        packageName: string;
        resolvedVersion: string;
        source: string;
      }>;
    };
    const lodash = dependencies.items.find((dependency) => dependency.packageName === "lodash");
    assert.equal(lodash?.resolvedVersion, "4.17.21");
    assert.equal(lodash?.source, "LOCKFILE");

    const findingsResponse = await fetch(
      `${server.baseUrl}/api/projects/${imported.projectId}/findings`,
      { headers: { authorization: `Bearer ${token}` } },
    );
    const findings = (await findingsResponse.json()) as {
      items: Array<{ id: string; osvId: string }>;
    };
    assert.equal(findingsResponse.status, 200);
    assert.equal(findings.items.length, 1);
    assert.equal(findings.items[0]?.osvId, "GHSA-TEST-LODASH");

    const vulnerabilityEmails = server.emails.messages.filter(
      (message) =>
        message.toEmail === email && message.title.includes("vulnerability found"),
    );
    assert.equal(vulnerabilityEmails.length, 1);
    assert.match(vulnerabilityEmails[0]?.body ?? "", /GHSA-TEST-LODASH/);
    assert.match(vulnerabilityEmails[0]?.body ?? "", /Prototype pollution/);
    assert.ok(vulnerabilityEmails[0]?.html);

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
    const findingsAfter = (await (
      await fetch(`${server.baseUrl}/api/projects/${imported.projectId}/findings`, {
        headers: { authorization: `Bearer ${token}` },
      })
    ).json()) as { items: unknown[] };
    assert.equal(findingsAfter.items.length, 1);

    const ignoreResponse = await fetch(`${server.baseUrl}/api/findings/${findings.items[0]?.id}`, {
      method: "PATCH",
      headers: jsonAuth(token),
      body: JSON.stringify({ status: "IGNORED" }),
    });
    assert.equal(ignoreResponse.status, 200);
  } finally {
    await server.close();
  }
});

test("OSV failure records a failed scan", async () => {
  const email = `scanfail-${Date.now()}@test.com`;
  const server = await startTestServer({
    vulnerabilitySource: new FakeVulnerabilitySource({}, true),
  });
  const packageJson = JSON.parse(await readFile(path.join(fixturesDir, "package.json"), "utf8"));
  const packageLock = JSON.parse(await readFile(path.join(fixturesDir, "package-lock.json"), "utf8"));

  try {
    const token = await registerWithOtp(server.baseUrl, server.emails, "Owner", email, "Password123");
    const importResponse = await fetch(`${server.baseUrl}/api/projects/import`, {
      method: "POST",
      headers: jsonAuth(token),
      body: JSON.stringify({ name: `fail-${Date.now()}`, packageJson, packageLock }),
    });
    const imported = (await importResponse.json()) as { projectId: string };
    assert.equal(importResponse.status, 201);

    const scans = (await (
      await fetch(`${server.baseUrl}/api/projects/${imported.projectId}/scans`, {
        headers: { authorization: `Bearer ${token}` },
      })
    ).json()) as { items: Array<{ status: string; error: string | null }> };
    assert.equal(scans.items[0]?.status, "FAILED");
    assert.equal(scans.items[0]?.error, "OSV scan failed");
  } finally {
    await server.close();
  }
});

test("import scans nested lockfile packages", async () => {
  const email = `nested-${Date.now()}@test.com`;
  const server = await startTestServer({
    vulnerabilitySource: new FakeVulnerabilitySource({
      ms: [
        {
          osvId: "GHSA-TEST-MS",
          summary: "Nested advisory",
          aliases: [],
          severity: found("LOW"),
          fixedVersion: missing,
          rawPayload: { id: "GHSA-TEST-MS" },
        },
      ],
    }),
  });

  try {
    const token = await registerWithOtp(server.baseUrl, server.emails, "Owner", email, "Password123");
    const importResponse = await fetch(`${server.baseUrl}/api/projects/import`, {
      method: "POST",
      headers: jsonAuth(token),
      body: JSON.stringify({
        name: `nested-${Date.now()}`,
        packageJson: { dependencies: { lodash: "^4.17.21" } },
        packageLock: {
          packages: {
            "node_modules/lodash": { version: "4.17.21" },
            "node_modules/lodash/node_modules/ms": { version: "2.0.0" },
          },
        },
      }),
    });
    const imported = (await importResponse.json()) as { projectId: string; imported: number };
    assert.equal(importResponse.status, 201);
    assert.equal(imported.imported, 2);

    const findings = (await (
      await fetch(`${server.baseUrl}/api/projects/${imported.projectId}/findings`, {
        headers: { authorization: `Bearer ${token}` },
      })
    ).json()) as { items: Array<{ osvId: string; packageName: string }> };
    assert.equal(findings.items[0]?.packageName, "ms");
    assert.equal(findings.items[0]?.osvId, "GHSA-TEST-MS");
  } finally {
    await server.close();
  }
});

test("import rejects a lockfile with too many packages", async () => {
  const email = `too-many-${Date.now()}@test.com`;
  const server = await startTestServer();
  const packages: Record<string, { version: string }> = {};
  for (let index = 0; index < 501; index += 1) {
    packages[`node_modules/pkg-${index}`] = { version: "1.0.0" };
  }

  try {
    const token = await registerWithOtp(server.baseUrl, server.emails, "Owner", email, "Password123");
    const importResponse = await fetch(`${server.baseUrl}/api/projects/import`, {
      method: "POST",
      headers: jsonAuth(token),
      body: JSON.stringify({
        name: `huge-${Date.now()}`,
        packageJson: { name: "huge" },
        packageLock: { packages },
      }),
    });
    assert.equal(importResponse.status, 400);
  } finally {
    await server.close();
  }
});

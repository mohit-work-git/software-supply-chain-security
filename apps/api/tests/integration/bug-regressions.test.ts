import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import type { IVulnerabilitySource } from "../../src/adapters/osv/vulnerability-source.js";
import { prisma } from "../../src/db/prisma.js";
import {
  FakePackageRegistry,
  lodashAdvisory,
} from "../helpers/in-memory-registry-and-osv.js";
import { jsonAuth, registerWithOtp, startTestServer } from "../helpers/http.js";

const PASSWORD = "Password123";
const VULNERABLE_VERSION = "4.17.21";
const MISSING_ALERT_ID = "00000000-0000-4000-8000-000000000000";
const ALERT_ADVISORY_ID = `GHSA-ALERT-${randomUUID()}`;

type User = { token: string };
type ErrorBody = { error?: { code: string } };

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: User;
let outsider: User;

async function registerUser(name: string): Promise<User> {
  const email = `${name.toLowerCase()}-${randomUUID()}@test.com`;
  const token = await registerWithOtp(server.baseUrl, server.emails, name, email, PASSWORD);
  return { token };
}

async function send(
  path: string,
  options: { method?: string; user?: User; body?: unknown } = {},
) {
  const response = await fetch(`${server.baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers: options.user ? jsonAuth(options.user.token) : { "content-type": "application/json" },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: (text ? JSON.parse(text) : {}) as ErrorBody & {
      projectId?: string;
      id?: string;
      imported?: number;
      alerts?: { items: Array<{ id: string }> };
    },
  };
}

function lockedLodash() {
  return {
    packageJson: { dependencies: { lodash: VULNERABLE_VERSION } },
    packageLock: { packages: { "node_modules/lodash": { version: VULNERABLE_VERSION } } },
  };
}

before(async () => {
  const vulnerabilitySource: IVulnerabilitySource = {
    async queryBatch(queries) {
      return queries.map((query) =>
        query.packageName === "lodash" && query.version === VULNERABLE_VERSION
          ? [{ ...lodashAdvisory(), osvId: ALERT_ADVISORY_ID }]
          : [],
      );
    },
  };
  server = await startTestServer({
    packageRegistry: new FakePackageRegistry({ lodash: [VULNERABLE_VERSION] }),
    vulnerabilitySource,
  });
  owner = await registerUser("Owner");
  outsider = await registerUser("Outsider");
});

after(async () => {
  if (server) {
    await server.close();
  }
  await prisma.$disconnect();
});

test("null bytes in names and package queries return 400", async () => {
  const project = await send("/api/projects", {
    method: "POST",
    user: owner,
    body: { name: `safe-${randomUUID()}`, contributorPackagePermission: "CANNOT_MODIFY" },
  });
  assert.equal(project.status, 201);

  const cases = [
    send("/api/projects", {
      method: "POST",
      user: owner,
      body: { name: "null\u0000byte", contributorPackagePermission: "CANNOT_MODIFY" },
    }),
    send("/api/auth/register", {
      method: "POST",
      body: {
        name: "Null\u0000Name",
        email: `null-${randomUUID()}@test.com`,
        password: PASSWORD,
      },
    }),
    send("/api/projects/import", {
      method: "POST",
      user: owner,
      body: {
        name: `null-pkg-${randomUUID()}`,
        packageJson: { dependencies: { "lodash\u0000": VULNERABLE_VERSION } },
      },
    }),
    send(`/api/projects/${project.body.id}/findings?package=${encodeURIComponent("lodash\u0000")}`, {
      user: owner,
    }),
  ];

  for (const pending of cases) {
    const response = await pending;
    assert.equal(response.status, 400);
  }
});

test("invalid manifest package names and versions return 400", async () => {
  const manifests = [
    { dependencies: { "../evil": "1.0.0" } },
    { dependencies: { "bad pkg": "1.0.0" } },
    { dependencies: { ["a".repeat(215)]: "1.0.0" } },
    { dependencies: { lodash: null } },
    { dependencies: { lodash: 123 } },
    { dependencies: { lodash: {} } },
    { dependencies: { lodash: [] } },
    { dependencies: { lodash: "" } },
    { dependencies: "lodash" },
    { dependencies: ["lodash"] },
  ];

  for (const packageJson of manifests) {
    const response = await send("/api/projects/import", {
      method: "POST",
      user: owner,
      body: { name: `invalid-${randomUUID()}`, packageJson },
    });
    assert.equal(response.status, 400);
  }
});

test("outsider marking another user's alert read receives 404", async () => {
  const imported = await send("/api/projects/import", {
    method: "POST",
    user: owner,
    body: { name: `alert-${randomUUID()}`, ...lockedLodash() },
  });
  assert.equal(imported.status, 201);

  const inbox = await send("/api/notifications?alertsPage=1&limit=5", { user: owner });
  const alertId = inbox.body.alerts?.items[0]?.id;
  assert.ok(alertId);

  const outsiderRead = await send(`/api/alerts/${alertId}/read`, {
    method: "POST",
    user: outsider,
  });
  const missingRead = await send(`/api/alerts/${MISSING_ALERT_ID}/read`, {
    method: "POST",
    user: outsider,
  });

  assert.equal(outsiderRead.status, 404);
  assert.equal(missingRead.status, 404);
});

test("concurrent manifest updates on the same project succeed", async () => {
  const created = await send("/api/projects", {
    method: "POST",
    user: owner,
    body: { name: `race-${randomUUID()}`, contributorPackagePermission: "CANNOT_MODIFY" },
  });
  assert.equal(created.status, 201);

  const responses = await Promise.all(
    Array.from({ length: 3 }, () =>
      send(`/api/projects/${created.body.id}/manifest`, {
        method: "PUT",
        user: owner,
        body: lockedLodash(),
      }),
    ),
  );

  assert.deepEqual(
    responses.map((response) => response.status),
    [200, 200, 200],
  );
  const current = await prisma.dependency.count({
    where: { projectId: created.body.id, isCurrent: true },
  });
  assert.equal(current, 1);
});

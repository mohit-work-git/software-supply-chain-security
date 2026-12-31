import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { MAX_NAME_LENGTH, MAX_PASSWORD_BYTES } from "@sscs/shared";
import { prisma } from "../../src/db/prisma.js";
import { MAX_MANIFEST_DEPENDENCIES } from "../../src/constants/index.js";
import type { IVulnerabilitySource } from "../../src/adapters/osv/vulnerability-source.js";
import { FakePackageRegistry, lodashAdvisory } from "../helpers/in-memory-registry-and-osv.js";
import {
  joinProjectWithInviteKey,
  jsonAuth,
  registerWithOtp,
  startTestServer,
} from "../helpers/http.js";

const PASSWORD = "Password123";
const AUDIT_ADVISORY_ID = `GHSA-AUDIT-${randomUUID()}`;
const VULNERABLE_VERSION = "4.17.21";
const FIXED_VERSION = "4.17.22";
const FAILING_PACKAGE = "registry-failure";
const OVERSIZED_BODY_BYTES = 2 * 1024 * 1024 + 1;

type User = { token: string; email: string };
type RequestOptions = {
  method?: string;
  user?: User;
  body?: unknown;
};
type Page<T> = { items: T[]; page: number; total: number };
type ResponseBody = {
  id: string;
  projectId: string;
  inviteKey: string;
  status: string;
  imported: number;
  unresolved: number;
  name: string;
  contributorPackagePermission: string;
  approval: { id: string };
  items: Array<{ id: string; status: string; action: string; scope: string; installPath: string }>;
  alerts: Page<unknown>;
  approvals: Page<unknown>;
};

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: User;
let contributor: User;
let outsider: User;

const registry = new FakePackageRegistry({ lodash: [VULNERABLE_VERSION, FIXED_VERSION] });
const vulnerabilities: IVulnerabilitySource = {
  async queryBatch(queries) {
    return queries.map((query) =>
      query.packageName === "lodash" && query.version === VULNERABLE_VERSION
        ? [{ ...lodashAdvisory(), osvId: AUDIT_ADVISORY_ID }]
        : [],
    );
  },
};

async function registerUser(name: string): Promise<User> {
  const email = `${name.toLowerCase()}-${randomUUID()}@test.com`;
  const token = await registerWithOtp(server.baseUrl, server.emails, name, email, PASSWORD);
  return { token, email };
}

async function send(path: string, options: RequestOptions = {}) {
  const response = await fetch(`${server.baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers: options.user
      ? jsonAuth(options.user.token)
      : { "content-type": "application/json" },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: (text ? JSON.parse(text) : {}) as ResponseBody,
  };
}

function lockedManifest(version: string) {
  return {
    packageJson: { dependencies: { lodash: version } },
    packageLock: { packages: { "node_modules/lodash": { version } } },
  };
}

function oversizedManifest() {
  const dependencies = Object.fromEntries(
    Array.from({ length: MAX_MANIFEST_DEPENDENCIES + 1 }, (_, index) => [
      `package-${index}`,
      "1.0.0",
    ]),
  );
  return { dependencies };
}

async function importProject(manifest: Record<string, unknown> = lockedManifest(VULNERABLE_VERSION)) {
  const name = `audit-${randomUUID()}`;
  const response = await send("/api/projects/import", {
    method: "POST",
    user: owner,
    body: { name, contributorPackagePermission: "APPROVAL_REQUIRED", ...manifest },
  });
  assert.equal(response.status, 201);
  return { name, id: response.body.projectId };
}

async function sharedProject() {
  const project = await importProject();
  await joinProjectWithInviteKey(server.baseUrl, owner.token, contributor.token, project.id);
  return project;
}

async function readFinding(projectId: string) {
  const finding = await prisma.finding.findFirstOrThrow({
    where: { dependency: { projectId } },
    include: { dependency: true },
  });
  return finding;
}

async function updateFinding(findingId: string, status: string) {
  return send(`/api/findings/${findingId}`, { method: "PATCH", user: owner, body: { status } });
}

async function countOwnerProjects(name: string) {
  return prisma.project.count({ where: { name, owner: { email: owner.email } } });
}

before(async () => {
  const listVersions = registry.listVersions.bind(registry);
  registry.listVersions = async (packageName: string) => {
    if (packageName === FAILING_PACKAGE) {
      throw new Error("registry unavailable");
    }
    return listVersions(packageName);
  };
  server = await startTestServer({ packageRegistry: registry, vulnerabilitySource: vulnerabilities });
  owner = await registerUser("Owner");
  contributor = await registerUser("Contributor");
  outsider = await registerUser("Outsider");
});

after(async () => {
  if (server) {
    await server.close();
  }
  await prisma.$disconnect();
});

test("rejected imports leave no new project", async () => {
  const manifests = [
    oversizedManifest(),
    { dependencies: { "": "1.0.0" } },
    { dependencies: { "   ": "1.0.0" } },
    {
      dependencies: { lodash: VULNERABLE_VERSION },
      devDependencies: { lodash: FIXED_VERSION },
    },
  ];

  for (const packageJson of manifests) {
    const name = `rejected-${randomUUID()}`;

    const response = await send("/api/projects/import", {
      method: "POST",
      user: owner,
      body: { name, packageJson },
    });

    assert.ok(response.status >= 400, `unexpected status ${response.status}`);
    assert.equal(await countOwnerProjects(name), 0);
  }
});

test("registry outage imports the package as unresolved", async () => {
  const name = `unresolved-${randomUUID()}`;
  const response = await send("/api/projects/import", {
    method: "POST",
    user: owner,
    body: {
      name,
      packageJson: { dependencies: { [FAILING_PACKAGE]: "1.0.0" } },
    },
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.imported, 1);
  assert.equal(response.body.unresolved, 1);
});

test("identical production and development dependencies are stored once as production", async () => {
  const manifest = {
    dependencies: { lodash: VULNERABLE_VERSION },
    devDependencies: { lodash: VULNERABLE_VERSION },
  };

  const project = await importProject({ packageJson: manifest });

  const dependencies = await prisma.dependency.findMany({ where: { projectId: project.id } });
  assert.equal(dependencies.length, 1);
  assert.equal(dependencies[0]?.scope, "PROD");
});

test("importing under an existing project name returns conflict and preserves the project", async () => {
  const project = await importProject();
  const beforeProject = await prisma.project.findUniqueOrThrow({ where: { id: project.id } });
  const beforeDependencies = await prisma.dependency.findMany({ where: { projectId: project.id } });

  const response = await send("/api/projects/import", {
    method: "POST",
    user: owner,
    body: {
      name: project.name,
      ...lockedManifest(FIXED_VERSION),
      contributorPackagePermission: "CAN_MODIFY",
    },
  });

  assert.equal(response.status, 409);
  assert.deepEqual(
    await prisma.project.findUniqueOrThrow({ where: { id: project.id } }),
    beforeProject,
  );
  assert.deepEqual(
    await prisma.dependency.findMany({ where: { projectId: project.id } }),
    beforeDependencies,
  );
});

test("concurrent imports under the same project name create only one project", async () => {
  const name = `concurrent-${randomUUID()}`;
  const request = {
    method: "POST",
    user: owner,
    body: { name, ...lockedManifest(VULNERABLE_VERSION) },
  };

  const responses = await Promise.all([
    send("/api/projects/import", request),
    send("/api/projects/import", request),
  ]);

  assert.deepEqual(responses.map((response) => response.status).sort(), [201, 409]);
  assert.equal(await countOwnerProjects(name), 1);
});

test("upgrading a dependency resolves its finding when a lockfile is added", async () => {
  const project = await importProject({
    packageJson: { dependencies: { lodash: VULNERABLE_VERSION } },
  });
  const original = await readFinding(project.id);

  const response = await send(`/api/projects/${project.id}/manifest`, {
    method: "PUT",
    user: owner,
    body: lockedManifest(FIXED_VERSION),
  });
  assert.equal(response.status, 200);

  const upgraded = await readFinding(project.id);
  assert.equal(upgraded.id, original.id);
  assert.equal(upgraded.status, "RESOLVED");
  assert.equal(upgraded.dependency.installPath, "node_modules/lodash");
});

test("removing a dependency resolves its findings", async () => {
  const project = await importProject();

  const response = await send(`/api/projects/${project.id}/manifest`, {
    method: "PUT",
    user: owner,
    body: { packageJson: {} },
  });

  assert.equal(response.status, 200);
  assert.equal((await readFinding(project.id)).status, "RESOLVED");
});

test("rescanning reopens fixed findings while preserving ignored findings", async () => {
  const project = await importProject();
  const finding = await readFinding(project.id);
  await updateFinding(finding.id, "FIXED");

  await send(`/api/projects/${project.id}/scans`, { method: "POST", user: owner });
  const afterFixedScan = await readFinding(project.id);
  await updateFinding(finding.id, "IGNORED");
  await send(`/api/projects/${project.id}/scans`, { method: "POST", user: owner });
  const afterIgnoredScan = await readFinding(project.id);

  assert.equal(afterFixedScan.status, "OPEN");
  assert.equal(afterIgnoredScan.status, "IGNORED");
});

test("the owner can reopen an ignored finding", async () => {
  const project = await importProject();
  const finding = await readFinding(project.id);
  await updateFinding(finding.id, "IGNORED");

  const response = await updateFinding(finding.id, "OPEN");

  assert.equal(response.status, 200);
  assert.equal(response.body.status, "OPEN");
  const audit = await prisma.auditLog.count({
    where: { projectId: project.id, action: "FINDING_REOPENED" },
  });
  assert.equal(audit, 1);
});

test("renaming a project to its current name writes no audit entry", async () => {
  const project = await importProject();

  const response = await send(`/api/projects/${project.id}`, {
    method: "PATCH",
    user: owner,
    body: { name: project.name },
  });

  assert.equal(response.status, 200);
  const audit = await prisma.auditLog.count({
    where: { projectId: project.id, action: "PROJECT_RENAMED" },
  });
  assert.equal(audit, 0);
});

test("owners joining their own project receive forbidden", async () => {
  const project = await importProject();
  const invite = await send(`/api/projects/${project.id}/invite-key`, { user: owner });

  const response = await send("/api/projects/join", {
    method: "POST",
    user: owner,
    body: { inviteKey: invite.body.inviteKey },
  });

  assert.equal(response.status, 403);
});

test("invitation endpoints do not email existing members", async () => {
  const project = await sharedProject();
  const beforeCount = server.emails.messages.length;

  for (const endpoint of ["contributors", "invites"]) {
    const existing = await send(`/api/projects/${project.id}/${endpoint}`, {
      method: "POST",
      user: owner,
      body: { email: contributor.email },
    });
    const self = await send(`/api/projects/${project.id}/${endpoint}`, {
      method: "POST",
      user: owner,
      body: { email: owner.email },
    });

    assert.equal(existing.status, 409);
    assert.equal(self.status, 403);
  }
  assert.equal(server.emails.messages.length, beforeCount);
});

test("reading the invite key of an archived project does not rotate it", async () => {
  const project = await importProject();
  await send(`/api/projects/${project.id}/invite-key`, { user: owner });
  await prisma.project.update({
    where: { id: project.id },
    data: { inviteKeyExpiresAt: new Date(0) },
  });
  await send(`/api/projects/${project.id}/archive`, { method: "POST", user: owner });
  const previous = await prisma.project.findUniqueOrThrow({ where: { id: project.id } });

  const response = await send(`/api/projects/${project.id}/invite-key`, { user: owner });

  assert.equal(response.status, 403);
  const current = await prisma.project.findUniqueOrThrow({ where: { id: project.id } });
  assert.equal(current.inviteKey, previous.inviteKey);
  assert.equal(current.inviteKeyCipher, previous.inviteKeyCipher);
});

test("oversized contributor changes do not create approval requests", async () => {
  const project = await sharedProject();

  const response = await send(`/api/projects/${project.id}/manifest`, {
    method: "PUT",
    user: contributor,
    body: { packageJson: oversizedManifest() },
  });

  assert.equal(response.status, 400);
  assert.equal(await prisma.packageChangeRequest.count({ where: { projectId: project.id } }), 0);
});

test("approval decisions hide the request from outsiders", async () => {
  const project = await sharedProject();
  const pending = await send(`/api/projects/${project.id}/manifest`, {
    method: "PUT",
    user: contributor,
    body: { packageJson: {} },
  });

  for (const decision of ["approve", "reject"]) {
    const path = `/api/approvals/${pending.body.approval.id}/${decision}`;
    const outsideResponse = await send(path, { method: "POST", user: outsider });
    const contributorResponse = await send(path, { method: "POST", user: contributor });

    assert.equal(outsideResponse.status, 404);
    assert.equal(contributorResponse.status, 403);
  }
});

test("alerts and approvals can be paginated independently", async () => {
  const inbox = await send("/api/notifications?alertsPage=1&approvalsPage=2&limit=1", {
    user: owner,
  });

  assert.equal(inbox.status, 200);
  assert.equal(inbox.body.alerts.page, 1);
  assert.equal(inbox.body.approvals.page, 2);

  const legacy = await send("/api/notifications?page=2", { user: owner });
  assert.equal(legacy.body.alerts.page, 2);
  assert.equal(legacy.body.approvals.page, 2);

  const invalid = await send("/api/notifications?alertsPage=0", { user: owner });
  assert.equal(invalid.status, 400);
});

test("invalid request bodies return client errors", async () => {
  const cases = [
    { contentType: "application/json", body: "{", status: 400 },
    {
      contentType: "application/json",
      body: JSON.stringify({ value: "a".repeat(OVERSIZED_BODY_BYTES) }),
      status: 413,
    },
    { contentType: "application/json; charset=latin1", body: "{}", status: 415 },
  ];

  for (const invalid of cases) {
    const response = await fetch(`${server.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": invalid.contentType },
      body: invalid.body,
    });

    assert.equal(response.status, invalid.status);
    await response.text();
  }
});

test("names and passwords beyond their limits are rejected", async () => {
  const longName = "a".repeat(MAX_NAME_LENGTH + 1);
  const longPassword = "é".repeat(MAX_PASSWORD_BYTES / 2 + 1);
  const requests: Array<{ path: string; method: string; body: unknown }> = [
    {
      path: "/api/projects",
      method: "POST",
      body: { name: longName, contributorPackagePermission: "CANNOT_MODIFY" },
    },
    { path: "/api/projects/import", method: "POST", body: { name: longName, packageJson: {} } },
    {
      path: "/api/auth/register",
      method: "POST",
      body: { name: longName, email: `long-${randomUUID()}@test.com`, password: PASSWORD },
    },
    {
      path: "/api/auth/register",
      method: "POST",
      body: { name: "Long", email: `long-${randomUUID()}@test.com`, password: longPassword },
    },
    { path: "/api/auth/login", method: "POST", body: { email: owner.email, password: longPassword } },
    { path: "/api/auth/me", method: "DELETE", body: { password: longPassword } },
  ];

  for (const request of requests) {
    const response = await send(request.path, {
      method: request.method,
      user: owner,
      body: request.body,
    });

    assert.equal(response.status, 400, request.path);
  }
});

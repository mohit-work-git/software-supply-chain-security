import assert from "node:assert/strict";
import test from "node:test";
import { prisma } from "../../src/db/prisma.js";
import { registerAndLogin, startTestServer } from "../helpers/http.js";

const password = "Password123";

test("contributor package changes follow the project permission", async () => {
  const ownerEmail = `owner-${Date.now()}@test.com`;
  const contributorEmail = `contributor-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    const ownerToken = await registerAndLogin(
      server.baseUrl,
      server.emails,
      "Owner",
      ownerEmail,
      password,
    );
    const contributorToken = await registerAndLogin(
      server.baseUrl,
      server.emails,
      "Contributor",
      contributorEmail,
      password,
    );

    const missingPermission = await fetch(`${server.baseUrl}/api/projects`, {
      method: "POST",
      headers: jsonAuth(ownerToken),
      body: JSON.stringify({ name: `locked-${Date.now()}` }),
    });
    assert.equal(missingPermission.status, 400);

    const lockedProject = await createProject(
      server.baseUrl,
      ownerToken,
      `locked-${Date.now()}`,
      "CANNOT_MODIFY",
    );
    await inviteContributor(
      server.baseUrl,
      ownerToken,
      lockedProject.id,
      contributorEmail,
    );

    const blocked = await updateManifest(
      server.baseUrl,
      contributorToken,
      lockedProject.id,
      { dependencies: { lodash: "4.17.21" } },
    );
    assert.equal(blocked.status, 403);

    const approvalProject = await createProject(
      server.baseUrl,
      ownerToken,
      `approval-${Date.now()}`,
      "APPROVAL_REQUIRED",
    );
    await inviteContributor(
      server.baseUrl,
      ownerToken,
      approvalProject.id,
      contributorEmail,
    );

    const pending = await updateManifest(
      server.baseUrl,
      contributorToken,
      approvalProject.id,
      { dependencies: { lodash: "4.17.21" } },
    );
    const pendingBody = (await pending.json()) as {
      status: string;
      approval: { id: string };
    };
    assert.equal(pending.status, 202);
    assert.equal(pendingBody.status, "PENDING");
    assert.ok(
      server.emails.messages.some(
        (message) =>
          message.toEmail === ownerEmail &&
          message.title === `${contributorEmail} requested a package.json change`,
      ),
    );

    const inboxResponse = await fetch(`${server.baseUrl}/api/notifications`, {
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    const inbox = (await inboxResponse.json()) as {
      alerts: unknown[];
      approvals: Array<{ id: string; status: string }>;
    };
    assert.equal(inboxResponse.status, 200);
    assert.ok(inbox.approvals.some((approval) => approval.id === pendingBody.approval.id));

    const approveResponse = await fetch(
      `${server.baseUrl}/api/approvals/${pendingBody.approval.id}/approve`,
      { method: "POST", headers: { authorization: `Bearer ${ownerToken}` } },
    );
    assert.equal(approveResponse.status, 200);

    const decidedInboxResponse = await fetch(`${server.baseUrl}/api/notifications`, {
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    const decidedInbox = (await decidedInboxResponse.json()) as {
      approvals: Array<{ id: string; status: string }>;
    };
    assert.equal(decidedInboxResponse.status, 200);
    assert.equal(
      decidedInbox.approvals.some((approval) => approval.id === pendingBody.approval.id),
      false,
    );

    const dependenciesResponse = await fetch(
      `${server.baseUrl}/api/projects/${approvalProject.id}/dependencies`,
      { headers: { authorization: `Bearer ${ownerToken}` } },
    );
    const dependencies = (await dependenciesResponse.json()) as Array<{
      packageName: string;
    }>;
    assert.equal(dependenciesResponse.status, 200);
    assert.equal(dependencies[0]?.packageName, "lodash");
  } finally {
    await server.close();
    const users = await prisma.user.findMany({
      where: { email: { in: [ownerEmail, contributorEmail] } },
    });
    await prisma.project.deleteMany({
      where: { ownerId: { in: users.map((user) => user.id) } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [ownerEmail, contributorEmail] } },
    });
  }
});

async function createProject(
  baseUrl: string,
  token: string,
  name: string,
  contributorPackagePermission: string,
) {
  const response = await fetch(`${baseUrl}/api/projects`, {
    method: "POST",
    headers: jsonAuth(token),
    body: JSON.stringify({ name, contributorPackagePermission }),
  });
  assert.equal(response.status, 201);
  return (await response.json()) as { id: string };
}

async function inviteContributor(
  baseUrl: string,
  token: string,
  projectId: string,
  email: string,
) {
  const response = await fetch(`${baseUrl}/api/projects/${projectId}/contributors`, {
    method: "POST",
    headers: jsonAuth(token),
    body: JSON.stringify({ email }),
  });
  assert.equal(response.status, 201);
}

async function updateManifest(
  baseUrl: string,
  token: string,
  projectId: string,
  packageJson: Record<string, unknown>,
) {
  return fetch(`${baseUrl}/api/projects/${projectId}/manifest`, {
    method: "PUT",
    headers: jsonAuth(token),
    body: JSON.stringify({ packageJson }),
  });
}

function jsonAuth(token: string) {
  return {
    "content-type": "application/json",
    authorization: `Bearer ${token}`,
  };
}

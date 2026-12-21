import assert from "node:assert/strict";
import test from "node:test";
import { prisma } from "../../src/db/prisma.js";
import { loginWithOtp, startTestServer } from "../helpers/http.js";

const password = "Password123";

test("owners delete projects, invite by key, and users can still create projects", async () => {
  const ownerEmail = `owner-${Date.now()}@test.com`;
  const contributorEmail = `contributor-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    const ownerToken = await registerAndLogin(server, "Owner", ownerEmail);
    const contributorToken = await registerAndLogin(
      server,
      "Contributor",
      contributorEmail,
    );

    const sharedProject = await createProject(
      server.baseUrl,
      ownerToken,
      `shared-${Date.now()}`,
    );

    const inviteKeyResponse = await fetch(
      `${server.baseUrl}/api/projects/${sharedProject.id}/invite-key`,
      { headers: { authorization: `Bearer ${ownerToken}` } },
    );
    const inviteKeyBody = (await inviteKeyResponse.json()) as { inviteKey: string };
    assert.equal(inviteKeyResponse.status, 200);
    assert.ok(inviteKeyBody.inviteKey);

    const emailInvite = await fetch(
      `${server.baseUrl}/api/projects/${sharedProject.id}/invites`,
      {
        method: "POST",
        headers: jsonAuth(ownerToken),
        body: JSON.stringify({ email: contributorEmail }),
      },
    );
    const emailInviteBody = (await emailInvite.json()) as { inviteKey: string };
    assert.equal(emailInvite.status, 201);
    assert.equal(emailInviteBody.inviteKey, inviteKeyBody.inviteKey);
    assert.ok(
      server.emails.messages.some(
        (message) =>
          message.toEmail === contributorEmail &&
          message.body.includes(inviteKeyBody.inviteKey),
      ),
    );

    const joinResponse = await fetch(`${server.baseUrl}/api/projects/join`, {
      method: "POST",
      headers: jsonAuth(contributorToken),
      body: JSON.stringify({ inviteKey: inviteKeyBody.inviteKey }),
    });
    assert.equal(joinResponse.status, 201);

    const contributorKeyResponse = await fetch(
      `${server.baseUrl}/api/projects/${sharedProject.id}/invite-key`,
      { headers: { authorization: `Bearer ${contributorToken}` } },
    );
    assert.equal(contributorKeyResponse.status, 403);

    const ownProject = await createProject(
      server.baseUrl,
      contributorToken,
      `own-${Date.now()}`,
    );
    const contributorProjects = await listProjects(server.baseUrl, contributorToken);
    assert.equal(contributorProjects.length, 2);
    assert.ok(contributorProjects.some((project) => project.id === ownProject.id));
    assert.ok(contributorProjects.some((project) => project.id === sharedProject.id));

    const contributorDelete = await fetch(
      `${server.baseUrl}/api/projects/${sharedProject.id}`,
      { method: "DELETE", headers: { authorization: `Bearer ${contributorToken}` } },
    );
    assert.equal(contributorDelete.status, 403);

    const ownerDelete = await fetch(
      `${server.baseUrl}/api/projects/${sharedProject.id}`,
      { method: "DELETE", headers: { authorization: `Bearer ${ownerToken}` } },
    );
    assert.equal(ownerDelete.status, 204);

    const missingProject = await fetch(
      `${server.baseUrl}/api/projects/${sharedProject.id}`,
      { headers: { authorization: `Bearer ${ownerToken}` } },
    );
    assert.equal(missingProject.status, 404);

    const deleteAccount = await fetch(`${server.baseUrl}/api/auth/me`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${contributorToken}` },
    });
    assert.equal(deleteAccount.status, 204);

    const deletedProfile = await fetch(`${server.baseUrl}/api/auth/me`, {
      headers: { authorization: `Bearer ${contributorToken}` },
    });
    assert.equal(deletedProfile.status, 401);

    const remainingOwnProject = await prisma.project.findUnique({
      where: { id: ownProject.id },
    });
    assert.equal(remainingOwnProject, null);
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

async function registerAndLogin(
  server: Awaited<ReturnType<typeof startTestServer>>,
  name: string,
  email: string,
) {
  await fetch(`${server.baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });
  return loginWithOtp(server.baseUrl, server.emails, email, password);
}

async function createProject(baseUrl: string, token: string, name: string) {
  const response = await fetch(`${baseUrl}/api/projects`, {
    method: "POST",
    headers: jsonAuth(token),
    body: JSON.stringify({
      name,
      contributorPackagePermission: "CANNOT_MODIFY",
    }),
  });
  assert.equal(response.status, 201);
  return (await response.json()) as { id: string };
}

async function listProjects(baseUrl: string, token: string) {
  const response = await fetch(`${baseUrl}/api/projects`, {
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 200);
  return (await response.json()) as Array<{ id: string }>;
}

function jsonAuth(token: string) {
  return {
    "content-type": "application/json",
    authorization: `Bearer ${token}`,
  };
}

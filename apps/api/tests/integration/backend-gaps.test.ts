import assert from "node:assert/strict";
import test from "node:test";
import { prisma } from "../../src/db/prisma.js";
import { loginWithOtp, startTestServer } from "../helpers/http.js";

const password = "Password123";

test("auth and project gaps reject stale access and expose history", async () => {
  const ownerEmail = `gap-owner-${Date.now()}@test.com`;
  const contributorEmail = `gap-contributor-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    const ownerToken = await registerAndLogin(server, "Owner", ownerEmail);
    const contributorToken = await registerAndLogin(
      server,
      "Contributor",
      contributorEmail,
    );
    const project = await createProject(server.baseUrl, ownerToken);

    const inviteResponse = await fetch(
      `${server.baseUrl}/api/projects/${project.id}/invite-key`,
      { headers: { authorization: `Bearer ${ownerToken}` } },
    );
    const invite = (await inviteResponse.json()) as {
      inviteKey: string;
      expiresAt: string;
    };
    assert.equal(inviteResponse.status, 200);
    assert.ok(Date.parse(invite.expiresAt) > Date.now());

    const joinResponse = await fetch(`${server.baseUrl}/api/projects/join`, {
      method: "POST",
      headers: jsonAuth(contributorToken),
      body: JSON.stringify({ inviteKey: invite.inviteKey }),
    });
    assert.equal(joinResponse.status, 201);

    const membersResponse = await fetch(
      `${server.baseUrl}/api/projects/${project.id}/contributors`,
      { headers: { authorization: `Bearer ${ownerToken}` } },
    );
    const members = (await membersResponse.json()) as Array<{
      userId: string;
      email: string;
      role: string;
    }>;
    assert.equal(membersResponse.status, 200);
    const contributor = members.find((member) => member.email === contributorEmail);
    assert.ok(contributor);

    const rotateResponse = await fetch(
      `${server.baseUrl}/api/projects/${project.id}/invite-key/rotate`,
      { method: "POST", headers: { authorization: `Bearer ${ownerToken}` } },
    );
    const rotated = (await rotateResponse.json()) as { inviteKey: string };
    assert.equal(rotateResponse.status, 200);
    assert.notEqual(rotated.inviteKey, invite.inviteKey);

    const staleJoin = await fetch(`${server.baseUrl}/api/projects/join`, {
      method: "POST",
      headers: jsonAuth(contributorToken),
      body: JSON.stringify({ inviteKey: invite.inviteKey }),
    });
    assert.equal(staleJoin.status, 404);

    const removeResponse = await fetch(
      `${server.baseUrl}/api/projects/${project.id}/contributors/${contributor.userId}`,
      { method: "DELETE", headers: { authorization: `Bearer ${ownerToken}` } },
    );
    assert.equal(removeResponse.status, 204);

    const removedAccess = await fetch(`${server.baseUrl}/api/projects/${project.id}`, {
      headers: { authorization: `Bearer ${contributorToken}` },
    });
    assert.equal(removedAccess.status, 404);

    const scansResponse = await fetch(
      `${server.baseUrl}/api/projects/${project.id}/scans`,
      { headers: { authorization: `Bearer ${ownerToken}` } },
    );
    assert.equal(scansResponse.status, 200);
    assert.ok(Array.isArray(await scansResponse.json()));

    const auditResponse = await fetch(
      `${server.baseUrl}/api/projects/${project.id}/audit-logs`,
      { headers: { authorization: `Bearer ${ownerToken}` } },
    );
    const auditLogs = (await auditResponse.json()) as Array<{ action: string }>;
    assert.equal(auditResponse.status, 200);
    assert.ok(auditLogs.some((log) => log.action === "PROJECT_CREATED"));

    const logoutResponse = await fetch(`${server.baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(logoutResponse.status, 204);

    const loggedOut = await fetch(`${server.baseUrl}/api/auth/me`, {
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(loggedOut.status, 401);

    const unknownResetRequest = await fetch(`${server.baseUrl}/api/auth/password/forgot`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: `missing-${Date.now()}@test.com` }),
    });
    assert.equal(unknownResetRequest.status, 200);

    const resetRequest = await fetch(`${server.baseUrl}/api/auth/password/forgot`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: contributorEmail }),
    });
    assert.equal(resetRequest.status, 200);

    const resetMessage = [...server.emails.messages]
      .reverse()
      .find(
        (message) =>
          message.toEmail === contributorEmail &&
          message.title === "Your password reset code",
      );
    const resetOtp = resetMessage?.body.match(/\b(\d{6})\b/)?.[1];
    assert.ok(resetOtp);

    const resetResponse = await fetch(`${server.baseUrl}/api/auth/password/reset`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: contributorEmail,
        otp: resetOtp,
        password: "Password456",
      }),
    });
    assert.equal(resetResponse.status, 200);

    const oldPasswordLogin = await fetch(`${server.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: contributorEmail, password }),
    });
    assert.equal(oldPasswordLogin.status, 401);

    const staleContributorToken = await fetch(`${server.baseUrl}/api/auth/me`, {
      headers: { authorization: `Bearer ${contributorToken}` },
    });
    assert.equal(staleContributorToken.status, 401);

    const freshToken = await loginWithOtp(
      server.baseUrl,
      server.emails,
      contributorEmail,
      "Password456",
    );
    const deleteAccount = await fetch(`${server.baseUrl}/api/auth/me`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${freshToken}` },
    });
    assert.equal(deleteAccount.status, 204);

    const deletedToken = await fetch(`${server.baseUrl}/api/projects`, {
      headers: { authorization: `Bearer ${freshToken}` },
    });
    assert.equal(deletedToken.status, 401);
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

async function createProject(baseUrl: string, token: string) {
  const response = await fetch(`${baseUrl}/api/projects`, {
    method: "POST",
    headers: jsonAuth(token),
    body: JSON.stringify({
      name: `gap-${Date.now()}`,
      contributorPackagePermission: "CANNOT_MODIFY",
    }),
  });
  assert.equal(response.status, 201);
  return (await response.json()) as { id: string };
}

function jsonAuth(token: string) {
  return {
    "content-type": "application/json",
    authorization: `Bearer ${token}`,
  };
}

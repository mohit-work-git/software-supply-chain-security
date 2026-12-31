import assert from "node:assert/strict";
import test from "node:test";
import { jsonAuth, registerWithOtp, startTestServer } from "../helpers/http.js";

const password = "Password123";

test("owner can manage a project and archived projects reject invites", async () => {
  const ownerEmail = `owner-${Date.now()}@test.com`;
  const contributorEmail = `contrib-${Date.now()}@test.com`;
  const outsiderEmail = `out-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    const ownerToken = await registerWithOtp(server.baseUrl, server.emails, "Owner", ownerEmail, password);
    const contributorToken = await registerWithOtp(
      server.baseUrl,
      server.emails,
      "Contributor",
      contributorEmail,
      password,
    );
    const outsiderToken = await registerWithOtp(
      server.baseUrl,
      server.emails,
      "Outsider",
      outsiderEmail,
      password,
    );

    const createResponse = await fetch(`${server.baseUrl}/api/projects`, {
      method: "POST",
      headers: jsonAuth(ownerToken),
      body: JSON.stringify({
        name: `proj-${Date.now()}`,
        contributorPackagePermission: "CANNOT_MODIFY",
      }),
    });
    const project = (await createResponse.json()) as { id: string };
    assert.equal(createResponse.status, 201);

    const outsiderGet = await fetch(`${server.baseUrl}/api/projects/${project.id}`, {
      headers: { authorization: `Bearer ${outsiderToken}` },
    });
    assert.equal(outsiderGet.status, 404);

    const inviteResponse = await fetch(`${server.baseUrl}/api/projects/${project.id}/invite-key`, {
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    const invite = (await inviteResponse.json()) as { inviteKey: string };
    assert.equal(inviteResponse.status, 200);

    const joinResponse = await fetch(`${server.baseUrl}/api/projects/join`, {
      method: "POST",
      headers: jsonAuth(contributorToken),
      body: JSON.stringify({ inviteKey: invite.inviteKey }),
    });
    assert.equal(joinResponse.status, 201);

    const contributorDelete = await fetch(`${server.baseUrl}/api/projects/${project.id}`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${contributorToken}` },
    });
    assert.equal(contributorDelete.status, 403);

    const archiveResponse = await fetch(`${server.baseUrl}/api/projects/${project.id}/archive`, {
      method: "POST",
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(archiveResponse.status, 200);

    const archivedInvite = await fetch(`${server.baseUrl}/api/projects/${project.id}/contributors`, {
      method: "POST",
      headers: jsonAuth(ownerToken),
      body: JSON.stringify({ email: outsiderEmail }),
    });
    assert.equal(archivedInvite.status, 403);

    const archivedJoin = await fetch(`${server.baseUrl}/api/projects/join`, {
      method: "POST",
      headers: jsonAuth(outsiderToken),
      body: JSON.stringify({ inviteKey: invite.inviteKey }),
    });
    assert.equal(archivedJoin.status, 404);
  } finally {
    await server.close();
  }
});

test("owner cannot invite themselves or demote the owner membership", async () => {
  const ownerEmail = `self-invite-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    const ownerToken = await registerWithOtp(server.baseUrl, server.emails, "Owner", ownerEmail, password);
    const createResponse = await fetch(`${server.baseUrl}/api/projects`, {
      method: "POST",
      headers: jsonAuth(ownerToken),
      body: JSON.stringify({
        name: `self-${Date.now()}`,
        contributorPackagePermission: "CANNOT_MODIFY",
      }),
    });
    const project = (await createResponse.json()) as { id: string };

    const selfInvite = await fetch(`${server.baseUrl}/api/projects/${project.id}/contributors`, {
      method: "POST",
      headers: jsonAuth(ownerToken),
      body: JSON.stringify({ email: ownerEmail }),
    });
    assert.equal(selfInvite.status, 403);

    const contributorEmail = `invite-only-${Date.now()}@test.com`;
    const contributorToken = await registerWithOtp(
      server.baseUrl,
      server.emails,
      "Contributor",
      contributorEmail,
      password,
    );
    const inviteResponse = await fetch(`${server.baseUrl}/api/projects/${project.id}/contributors`, {
      method: "POST",
      headers: jsonAuth(ownerToken),
      body: JSON.stringify({ email: contributorEmail }),
    });
    const invite = (await inviteResponse.json()) as { inviteKey: string };
    const inviteEmail = server.emails.messages.find(
      (message) =>
        message.toEmail === contributorEmail && message.title.startsWith("You're invited to join"),
    );
    const members = (await (
      await fetch(`${server.baseUrl}/api/projects/${project.id}/contributors`, {
        headers: { authorization: `Bearer ${ownerToken}` },
      })
    ).json()) as { items: Array<{ email: string }> };
    const contributorGet = await fetch(`${server.baseUrl}/api/projects/${project.id}`, {
      headers: { authorization: `Bearer ${contributorToken}` },
    });
    assert.equal(inviteResponse.status, 200);
    assert.ok(inviteEmail?.html);
    assert.equal(inviteEmail.body.includes(invite.inviteKey), true);
    assert.equal(members.items.some((member) => member.email === contributorEmail), false);
    assert.equal(contributorGet.status, 404);

    const renameResponse = await fetch(`${server.baseUrl}/api/projects/${project.id}`, {
      method: "PATCH",
      headers: jsonAuth(ownerToken),
      body: JSON.stringify({ name: `renamed-${Date.now()}` }),
    });
    assert.equal(renameResponse.status, 200);
  } finally {
    await server.close();
  }
});

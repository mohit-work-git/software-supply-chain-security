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
  } finally {
    await server.close();
  }
});

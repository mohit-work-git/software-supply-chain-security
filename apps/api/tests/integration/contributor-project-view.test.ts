import assert from "node:assert/strict";
import test from "node:test";
import { prisma } from "../../src/db/prisma.js";
import { registerAndLogin, startTestServer } from "../helpers/http.js";

const password = "Password123";

test("contributor can read project details and dependencies", async () => {
  const ownerEmail = `view-owner-${Date.now()}@test.com`;
  const contributorEmail = `view-contributor-${Date.now()}@test.com`;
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

    const importResponse = await fetch(`${server.baseUrl}/api/projects/import`, {
      method: "POST",
      headers: jsonAuth(ownerToken),
      body: JSON.stringify({
        name: `shared-view-${Date.now()}`,
        packageJson: {
          name: "shared-view",
          version: "1.0.0",
          dependencies: { lodash: "4.17.21" },
        },
      }),
    });
    const imported = (await importResponse.json()) as { projectId: string };
    assert.equal(importResponse.status, 201);

    const inviteResponse = await fetch(
      `${server.baseUrl}/api/projects/${imported.projectId}/contributors`,
      {
        method: "POST",
        headers: jsonAuth(ownerToken),
        body: JSON.stringify({ email: contributorEmail }),
      },
    );
    assert.equal(inviteResponse.status, 201);

    const projectResponse = await fetch(
      `${server.baseUrl}/api/projects/${imported.projectId}`,
      { headers: { authorization: `Bearer ${contributorToken}` } },
    );
    const project = (await projectResponse.json()) as { name: string };
    assert.equal(projectResponse.status, 200);
    assert.match(project.name, /^shared-view-/);

    const dependenciesResponse = await fetch(
      `${server.baseUrl}/api/projects/${imported.projectId}/dependencies`,
      { headers: { authorization: `Bearer ${contributorToken}` } },
    );
    const dependencies = (await dependenciesResponse.json()) as Array<{
      packageName: string;
    }>;
    assert.equal(dependenciesResponse.status, 200);
    assert.equal(dependencies[0]?.packageName, "lodash");

    const membersResponse = await fetch(
      `${server.baseUrl}/api/projects/${imported.projectId}/contributors`,
      { headers: { authorization: `Bearer ${contributorToken}` } },
    );
    const members = (await membersResponse.json()) as Array<{ email: string }>;
    assert.equal(membersResponse.status, 200);
    assert.ok(members.some((member) => member.email === ownerEmail));
    assert.ok(members.some((member) => member.email === contributorEmail));

    const auditResponse = await fetch(
      `${server.baseUrl}/api/projects/${imported.projectId}/audit-logs`,
      { headers: { authorization: `Bearer ${contributorToken}` } },
    );
    assert.equal(auditResponse.status, 200);
    assert.ok(Array.isArray(await auditResponse.json()));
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

function jsonAuth(token: string) {
  return {
    "content-type": "application/json",
    authorization: `Bearer ${token}`,
  };
}

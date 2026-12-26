import assert from "node:assert/strict";
import test from "node:test";
import { jsonAuth, registerWithOtp, startTestServer } from "../helpers/http.js";

const password = "Password123";

test("approval required path waits for the owner and reject leaves packages unchanged", async () => {
  const ownerEmail = `appr-owner-${Date.now()}@test.com`;
  const contributorEmail = `appr-contrib-${Date.now()}@test.com`;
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

    const createResponse = await fetch(`${server.baseUrl}/api/projects`, {
      method: "POST",
      headers: jsonAuth(ownerToken),
      body: JSON.stringify({
        name: `approval-${Date.now()}`,
        contributorPackagePermission: "APPROVAL_REQUIRED",
      }),
    });
    const project = (await createResponse.json()) as { id: string };

    await fetch(`${server.baseUrl}/api/projects/${project.id}/contributors`, {
      method: "POST",
      headers: jsonAuth(ownerToken),
      body: JSON.stringify({ email: contributorEmail }),
    });

    const pendingResponse = await fetch(`${server.baseUrl}/api/projects/${project.id}/manifest`, {
      method: "PUT",
      headers: jsonAuth(contributorToken),
      body: JSON.stringify({
        packageJson: { dependencies: { lodash: "4.17.21" } },
      }),
    });
    const pending = (await pendingResponse.json()) as {
      status: string;
      approval: { id: string };
    };
    assert.equal(pendingResponse.status, 202);
    assert.equal(pending.status, "PENDING");

    const inbox = (await (
      await fetch(`${server.baseUrl}/api/notifications`, {
        headers: { authorization: `Bearer ${ownerToken}` },
      })
    ).json()) as { alerts: { items: unknown[] }; approvals: { items: Array<{ id: string }> } };
    assert.equal(inbox.approvals.items[0]?.id, pending.approval.id);

    const rejectResponse = await fetch(
      `${server.baseUrl}/api/approvals/${pending.approval.id}/reject`,
      { method: "POST", headers: { authorization: `Bearer ${ownerToken}` } },
    );
    assert.equal(rejectResponse.status, 200);

    const dependencies = (await (
      await fetch(`${server.baseUrl}/api/projects/${project.id}/dependencies`, {
        headers: { authorization: `Bearer ${ownerToken}` },
      })
    ).json()) as { items: unknown[] };
    assert.equal(dependencies.items.length, 0);

    const secondPending = (await (
      await fetch(`${server.baseUrl}/api/projects/${project.id}/manifest`, {
        method: "PUT",
        headers: jsonAuth(contributorToken),
        body: JSON.stringify({ packageJson: { dependencies: { lodash: "4.17.21" } } }),
      })
    ).json()) as { approval: { id: string } };

    const approveResponse = await fetch(
      `${server.baseUrl}/api/approvals/${secondPending.approval.id}/approve`,
      { method: "POST", headers: { authorization: `Bearer ${ownerToken}` } },
    );
    assert.equal(approveResponse.status, 200);
    const applied = (await (
      await fetch(`${server.baseUrl}/api/projects/${project.id}/dependencies`, {
        headers: { authorization: `Bearer ${ownerToken}` },
      })
    ).json()) as { items: Array<{ packageName: string }> };
    assert.equal(applied.items[0]?.packageName, "lodash");

    const secondApprove = await fetch(
      `${server.baseUrl}/api/approvals/${secondPending.approval.id}/approve`,
      { method: "POST", headers: { authorization: `Bearer ${ownerToken}` } },
    );
    assert.equal(secondApprove.status, 409);
  } finally {
    await server.close();
  }
});

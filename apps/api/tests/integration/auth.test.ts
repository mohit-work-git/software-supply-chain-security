import assert from "node:assert/strict";
import test from "node:test";
import { prisma } from "../../src/db/prisma.js";
import { loginWithStubOtp, startTestServer } from "../helpers/http.js";

const password = "Password123";

test("register login and me complete the auth flow", async () => {
  const email = `mohit-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    const registerResponse = await fetch(`${server.baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Mohit", email, password }),
    });
    const registerBody = (await registerResponse.json()) as { message: string };

    assert.equal(registerResponse.status, 201);
    assert.equal(registerBody.message, "User registered successfully");

    const stored = await prisma.user.findUnique({ where: { email } });
    assert.ok(stored);
    assert.notEqual(stored.passwordHash, password);

    const failedLogin = await fetch(`${server.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password: "wrong-password" }),
    });
    assert.equal(failedLogin.status, 401);

    const token = await loginWithStubOtp(server.baseUrl, email, password);

    const meResponse = await fetch(`${server.baseUrl}/api/auth/me`, {
      headers: { authorization: `Bearer ${token}` },
    });
    const meBody = (await meResponse.json()) as { name: string; email: string };
    assert.equal(meResponse.status, 200);
    assert.equal(meBody.name, "Mohit");
    assert.equal(meBody.email, email);

    const unauthenticated = await fetch(`${server.baseUrl}/api/projects`);
    assert.equal(unauthenticated.status, 401);
  } finally {
    await server.close();
    await prisma.project.deleteMany({ where: { owner: { email } } });
    await prisma.user.deleteMany({ where: { email } });
  }
});

test("an owner can create and list a project", async () => {
  const email = `owner-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    await fetch(`${server.baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Owner", email, password }),
    });
    const token = await loginWithStubOtp(server.baseUrl, email, password);

    const createResponse = await fetch(`${server.baseUrl}/api/projects`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: "demo",
        contributorPackagePermission: "CANNOT_MODIFY",
      }),
    });
    const created = (await createResponse.json()) as { id: string; name: string };
    assert.equal(createResponse.status, 201);
    assert.equal(created.name, "demo");

    const listResponse = await fetch(`${server.baseUrl}/api/projects`, {
      headers: { authorization: `Bearer ${token}` },
    });
    const projects = (await listResponse.json()) as Array<{ id: string }>;
    assert.equal(listResponse.status, 200);
    assert.equal(projects.some((project) => project.id === created.id), true);
  } finally {
    await server.close();
    await prisma.project.deleteMany({ where: { owner: { email } } });
    await prisma.user.deleteMany({ where: { email } });
  }
});

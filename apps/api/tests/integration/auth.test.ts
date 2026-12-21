import assert from "node:assert/strict";
import test from "node:test";
import { prisma } from "../../src/db/prisma.js";
import { loginWithOtp, startTestServer } from "../helpers/http.js";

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

    const duplicateResponse = await fetch(`${server.baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Mohit", email, password }),
    });
    assert.equal(duplicateResponse.status, 409);

    const failedLogin = await fetch(`${server.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password: "wrong-password" }),
    });
    assert.equal(failedLogin.status, 401);

    const loginResponse = await fetch(`${server.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const loginBody = (await loginResponse.json()) as {
      requiresOtp: boolean;
      token?: string;
    };
    assert.equal(loginResponse.status, 200);
    assert.equal(loginBody.requiresOtp, true);
    assert.equal(loginBody.token, undefined);

    const wrongOtp = await fetch(`${server.baseUrl}/api/auth/login/otp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, otp: "000000" }),
    });
    assert.equal(wrongOtp.status, 401);

    const token = await loginWithOtp(
      server.baseUrl,
      server.emails,
      email,
      password,
    );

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
    await prisma.user.deleteMany({ where: { email } });
  }
});

test("resending a login OTP invalidates the previous code", async () => {
  const email = `resend-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    await fetch(`${server.baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Mohit", email, password }),
    });

    const loginResponse = await fetch(`${server.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    assert.equal(loginResponse.status, 200);
    const firstOtp = server.emails.lastLoginOtp(email);

    const resendResponse = await fetch(`${server.baseUrl}/api/auth/login/otp/resend`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const resendBody = (await resendResponse.json()) as { requiresOtp: boolean };
    assert.equal(resendResponse.status, 200);
    assert.equal(resendBody.requiresOtp, true);

    const secondOtp = server.emails.lastLoginOtp(email);
    assert.notEqual(secondOtp, firstOtp);

    const staleOtp = await fetch(`${server.baseUrl}/api/auth/login/otp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, otp: firstOtp }),
    });
    assert.equal(staleOtp.status, 401);

    const freshOtp = await fetch(`${server.baseUrl}/api/auth/login/otp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, otp: secondOtp }),
    });
    const freshBody = (await freshOtp.json()) as { token?: string };
    assert.equal(freshOtp.status, 200);
    assert.ok(freshBody.token);
  } finally {
    await server.close();
    await prisma.user.deleteMany({ where: { email } });
  }
});

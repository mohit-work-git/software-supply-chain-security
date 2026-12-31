import assert from "node:assert/strict";
import test from "node:test";
import { CapturingEmailNotificationService } from "../helpers/capturing-email-notification-service.js";
import { jsonAuth, registerWithOtp, startTestServer } from "../helpers/http.js";

const password = "Password123";

test("register and login email an OTP, then logout revokes the token", async () => {
  const email = `auth-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    const token = await registerWithOtp(server.baseUrl, server.emails, "Owner", email, password);
    assert.ok(server.emails.lastRegisterOtp(email));

    const loginResponse = await fetch(`${server.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    assert.equal(loginResponse.status, 200);
    const loginOtp = server.emails.lastLoginOtp(email);

    const otpResponse = await fetch(`${server.baseUrl}/api/auth/login/otp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, otp: loginOtp }),
    });
    const otpBody = (await otpResponse.json()) as { token?: string };
    assert.equal(otpResponse.status, 200);
    assert.ok(otpBody.token);

    const logoutResponse = await fetch(`${server.baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: jsonAuth(otpBody.token),
    });
    assert.equal(logoutResponse.status, 204);

    const meResponse = await fetch(`${server.baseUrl}/api/auth/me`, {
      headers: { authorization: `Bearer ${otpBody.token}` },
    });
    assert.equal(meResponse.status, 401);
    assert.ok(token);
  } finally {
    await server.close();
  }
});

test("password reset stays generic when mail delivery fails", async () => {
  const email = `reset-${Date.now()}@test.com`;
  const emails = new CapturingEmailNotificationService(["Your password reset code"]);

  const server = await startTestServer({ emailNotificationService: emails });

  try {
    await registerWithOtp(server.baseUrl, emails, "Owner", email, password);

    const forgotUnknown = await fetch(`${server.baseUrl}/api/auth/password/forgot`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: `missing-${Date.now()}@test.com` }),
    });
    const forgotKnown = await fetch(`${server.baseUrl}/api/auth/password/forgot`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });
    assert.equal(forgotUnknown.status, 200);
    assert.equal(forgotKnown.status, 200);
  } finally {
    await server.close();
  }
});

test("password reset consumes a pending login OTP", async () => {
  const email = `reset-login-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    await registerWithOtp(server.baseUrl, server.emails, "Owner", email, password);
    await fetch(`${server.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const loginOtp = server.emails.lastLoginOtp(email);

    await fetch(`${server.baseUrl}/api/auth/password/forgot`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const resetOtp = server.emails.lastResetOtp(email);
    const resetResponse = await fetch(`${server.baseUrl}/api/auth/password/reset`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, otp: resetOtp, password: "Password456" }),
    });
    assert.equal(resetResponse.status, 200);

    const leftoverLogin = await fetch(`${server.baseUrl}/api/auth/login/otp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, otp: loginOtp }),
    });
    assert.equal(leftoverLogin.status, 401);
  } finally {
    await server.close();
  }
});

test("a registration OTP can be consumed only once", async () => {
  const email = `register-once-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    await fetch(`${server.baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Owner", email, password }),
    });
    const otp = server.emails.lastRegisterOtp(email);
    const first = await fetch(`${server.baseUrl}/api/auth/register/otp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, otp }),
    });
    const second = await fetch(`${server.baseUrl}/api/auth/register/otp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, otp }),
    });
    assert.equal(first.status, 200);
    assert.equal(second.status, 401);
  } finally {
    await server.close();
  }
});

test("a taken email is rejected and a second password cannot replace a pending registration", async () => {
  const email = `pending-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    const firstRegister = await fetch(`${server.baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Owner", email, password }),
    });
    const originalOtp = server.emails.lastRegisterOtp(email);
    const overwrite = await fetch(`${server.baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Attacker", email, password: "Password999" }),
    });
    const stolenOtpAttempt = await fetch(`${server.baseUrl}/api/auth/register/otp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, otp: originalOtp }),
    });
    assert.equal(firstRegister.status, 200);
    assert.equal(overwrite.status, 200);
    assert.equal(stolenOtpAttempt.status, 200);

    const taken = await fetch(`${server.baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Other", email, password }),
    });
    const takenBody = (await taken.json()) as { error?: { message?: string } };
    assert.equal(taken.status, 409);
    assert.equal(takenBody.error?.message, "Email is already registered");
  } finally {
    await server.close();
  }
});

test("account deletion requires the current password", async () => {
  const email = `delete-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    const token = await registerWithOtp(server.baseUrl, server.emails, "Owner", email, password);
    const missingPassword = await fetch(`${server.baseUrl}/api/auth/me`, {
      method: "DELETE",
      headers: jsonAuth(token),
    });
    const wrongPassword = await fetch(`${server.baseUrl}/api/auth/me`, {
      method: "DELETE",
      headers: jsonAuth(token),
      body: JSON.stringify({ password: "WrongPassword" }),
    });
    const session = await fetch(`${server.baseUrl}/api/auth/me`, {
      headers: jsonAuth(token),
    });
    const deleted = await fetch(`${server.baseUrl}/api/auth/me`, {
      method: "DELETE",
      headers: jsonAuth(token),
      body: JSON.stringify({ password }),
    });
    assert.equal(missingPassword.status, 400);
    assert.equal(wrongPassword.status, 400);
    assert.deepEqual(await wrongPassword.json(), {
      error: { code: "INCORRECT_PASSWORD", message: "Incorrect password" },
    });
    assert.equal(session.status, 200);
    assert.equal(deleted.status, 204);
  } finally {
    await server.close();
  }
});

test("a login OTP can be consumed only once", async () => {
  const email = `otp-once-${Date.now()}@test.com`;
  const server = await startTestServer();

  try {
    await registerWithOtp(server.baseUrl, server.emails, "Owner", email, password);
    await fetch(`${server.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const otp = server.emails.lastLoginOtp(email);
    const first = await fetch(`${server.baseUrl}/api/auth/login/otp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, otp }),
    });
    const second = await fetch(`${server.baseUrl}/api/auth/login/otp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, otp }),
    });
    assert.equal(first.status, 200);
    assert.equal(second.status, 401);
  } finally {
    await server.close();
  }
});

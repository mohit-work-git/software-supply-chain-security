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

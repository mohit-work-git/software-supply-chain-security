import assert from "node:assert/strict";
import test from "node:test";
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

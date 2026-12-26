import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { createApp, type AppOverrides } from "../../src/app.js";
import { CapturingEmailNotificationService } from "./capturing-email-notification-service.js";
import { FakePackageRegistry, FakeVulnerabilitySource } from "./in-memory-registry-and-osv.js";

export async function startTestServer(overrides: AppOverrides = {}): Promise<{
  baseUrl: string;
  emails: CapturingEmailNotificationService;
  close: () => Promise<void>;
}> {
  const emails =
    overrides.emailNotificationService instanceof CapturingEmailNotificationService
      ? overrides.emailNotificationService
      : new CapturingEmailNotificationService();
  const { app } = createApp({
    emailNotificationService: emails,
    packageRegistry: overrides.packageRegistry ?? new FakePackageRegistry(),
    vulnerabilitySource: overrides.vulnerabilitySource ?? new FakeVulnerabilitySource(),
  });
  const server: Server = app.listen(0);
  const address = server.address() as AddressInfo;

  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    emails,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      }),
  };
}

export async function registerWithOtp(
  baseUrl: string,
  emails: CapturingEmailNotificationService,
  name: string,
  email: string,
  password: string,
): Promise<string> {
  const registerResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });
  const registerBody = (await registerResponse.json()) as { requiresOtp?: boolean };
  if (registerResponse.status !== 200 || registerBody.requiresOtp !== true) {
    throw new Error(`Register challenge failed with status ${registerResponse.status}`);
  }

  const otpResponse = await fetch(`${baseUrl}/api/auth/register/otp`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, otp: emails.lastRegisterOtp(email) }),
  });
  const otpBody = (await otpResponse.json()) as { token?: string };
  if (otpResponse.status !== 200 || !otpBody.token) {
    throw new Error(`Registration OTP verification failed with status ${otpResponse.status}`);
  }
  return otpBody.token;
}

export function jsonAuth(token: string) {
  return {
    "content-type": "application/json",
    authorization: `Bearer ${token}`,
  };
}

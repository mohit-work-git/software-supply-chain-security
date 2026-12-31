import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { createApp, type AppOverrides } from "../../src/app.js";
import { DisabledVulnerabilityExplainer } from "../../src/adapters/gemini/vulnerability-explainer.js";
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
    vulnerabilityExplainer:
      overrides.vulnerabilityExplainer ?? new DisabledVulnerabilityExplainer(),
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

export async function joinProjectWithInviteKey(
  baseUrl: string,
  ownerToken: string,
  contributorToken: string,
  projectId: string,
): Promise<void> {
  const inviteResponse = await fetch(`${baseUrl}/api/projects/${projectId}/invite-key`, {
    headers: { authorization: `Bearer ${ownerToken}` },
  });
  const invite = (await inviteResponse.json()) as { inviteKey?: string };
  if (inviteResponse.status !== 200 || !invite.inviteKey) {
    throw new Error(`Invite key lookup failed with status ${inviteResponse.status}`);
  }

  const joinResponse = await fetch(`${baseUrl}/api/projects/join`, {
    method: "POST",
    headers: jsonAuth(contributorToken),
    body: JSON.stringify({ inviteKey: invite.inviteKey }),
  });
  if (joinResponse.status !== 201) {
    throw new Error(`Join failed with status ${joinResponse.status}`);
  }
}

export function jsonAuth(token: string) {
  return {
    "content-type": "application/json",
    authorization: `Bearer ${token}`,
  };
}

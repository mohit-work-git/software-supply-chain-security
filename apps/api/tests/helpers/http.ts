import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { createApp } from "../../src/app.js";
import { CapturingEmailNotificationService } from "./capturing-email-notification-service.js";

export async function startTestServer(): Promise<{
  baseUrl: string;
  emails: CapturingEmailNotificationService;
  close: () => Promise<void>;
}> {
  const emails = new CapturingEmailNotificationService();
  const { app } = createApp(emails);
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

export async function readJson(response: Response): Promise<unknown> {
  return response.json();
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
    throw new Error(
      `Registration OTP verification failed with status ${otpResponse.status}`,
    );
  }

  return otpBody.token;
}

export async function registerAndLogin(
  baseUrl: string,
  emails: CapturingEmailNotificationService,
  name: string,
  email: string,
  password: string,
): Promise<string> {
  await registerWithOtp(baseUrl, emails, name, email, password);
  return loginWithOtp(baseUrl, emails, email, password);
}

export async function loginWithOtp(
  baseUrl: string,
  emails: CapturingEmailNotificationService,
  email: string,
  password: string,
): Promise<string> {
  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const loginBody = (await loginResponse.json()) as { requiresOtp?: boolean };

  if (loginResponse.status !== 200 || loginBody.requiresOtp !== true) {
    throw new Error(`Login challenge failed with status ${loginResponse.status}`);
  }

  const otpResponse = await fetch(`${baseUrl}/api/auth/login/otp`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, otp: emails.lastLoginOtp(email) }),
  });
  const otpBody = (await otpResponse.json()) as { token?: string };

  if (otpResponse.status !== 200 || !otpBody.token) {
    throw new Error(`OTP verification failed with status ${otpResponse.status}`);
  }

  return otpBody.token;
}

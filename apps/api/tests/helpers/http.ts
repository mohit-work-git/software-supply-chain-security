import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { createApp } from "../../src/app.js";

export const DEVELOPMENT_LOGIN_OTP = "000000";

export async function startTestServer(): Promise<{
  baseUrl: string;
  close: () => Promise<void>;
}> {
  const { app } = createApp();
  const server: Server = app.listen(0);
  const address = server.address() as AddressInfo;

  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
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

export async function loginWithStubOtp(
  baseUrl: string,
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
    body: JSON.stringify({ email, otp: DEVELOPMENT_LOGIN_OTP }),
  });
  const otpBody = (await otpResponse.json()) as { token?: string };

  if (otpResponse.status !== 200 || !otpBody.token) {
    throw new Error(`OTP verification failed with status ${otpResponse.status}`);
  }

  return otpBody.token;
}

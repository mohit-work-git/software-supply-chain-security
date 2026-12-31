import type { LoginRequestDto, RegisterRequestDto } from "@sscs/shared";
import { apiRequest, apiRequestEmpty } from "@/services/api/api-client";
import {
  challengeResponseSchema,
  loginResponseSchema,
  messageResponseSchema,
  userProfileSchema,
} from "../schemas/auth-response-schemas";

export function registerAccount(body: RegisterRequestDto) {
  return apiRequest("/api/auth/register", challengeResponseSchema, {
    method: "POST",
    body,
    authenticate: false,
  });
}

export function verifyRegisterOtp(body: { email: string; otp: string }) {
  return apiRequest("/api/auth/register/otp", loginResponseSchema, {
    method: "POST",
    body,
    authenticate: false,
  });
}

export function resendRegisterOtp(body: LoginRequestDto) {
  return apiRequest("/api/auth/register/otp/resend", challengeResponseSchema, {
    method: "POST",
    body,
    authenticate: false,
  });
}

export function login(body: LoginRequestDto) {
  return apiRequest("/api/auth/login", challengeResponseSchema, {
    method: "POST",
    body,
    authenticate: false,
  });
}

export function verifyLoginOtp(body: { email: string; otp: string }) {
  return apiRequest("/api/auth/login/otp", loginResponseSchema, {
    method: "POST",
    body,
    authenticate: false,
  });
}

export function resendLoginOtp(body: LoginRequestDto) {
  return apiRequest("/api/auth/login/otp/resend", challengeResponseSchema, {
    method: "POST",
    body,
    authenticate: false,
  });
}

export function requestPasswordReset(body: { email: string }) {
  return apiRequest("/api/auth/password/forgot", messageResponseSchema, {
    method: "POST",
    body,
    authenticate: false,
  });
}

export function resetPassword(body: { email: string; otp: string; password: string }) {
  return apiRequest("/api/auth/password/reset", messageResponseSchema, {
    method: "POST",
    body,
    authenticate: false,
  });
}

export function getCurrentUser() {
  return apiRequest("/api/auth/me", userProfileSchema);
}

export function logout() {
  return apiRequestEmpty("/api/auth/logout", { method: "POST" });
}

export function deleteAccount(body: { password: string }) {
  return apiRequestEmpty("/api/auth/me", { method: "DELETE", body });
}

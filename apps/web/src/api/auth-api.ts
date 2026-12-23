import type {
  LoginChallengeResponseDto,
  LoginResponseDto,
  RegisterChallengeResponseDto,
  UserProfileDto,
} from "@sscs/shared";
import { apiRequest } from "./client";
import type { MessageResponse } from "./types";

export function registerAccount(name: string, email: string, password: string) {
  return apiRequest<RegisterChallengeResponseDto>("/api/auth/register", {
    method: "POST",
    body: { name, email, password },
  });
}

export function verifyRegisterOtp(email: string, otp: string) {
  return apiRequest<LoginResponseDto>("/api/auth/register/otp", {
    method: "POST",
    body: { email, otp },
  });
}

export function resendRegisterOtp(email: string, password: string) {
  return apiRequest<RegisterChallengeResponseDto>("/api/auth/register/otp/resend", {
    method: "POST",
    body: { email, password },
  });
}

export function login(email: string, password: string) {
  return apiRequest<LoginChallengeResponseDto>("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export function verifyLoginOtp(email: string, otp: string) {
  return apiRequest<LoginResponseDto>("/api/auth/login/otp", {
    method: "POST",
    body: { email, otp },
  });
}

export function resendLoginOtp(email: string, password: string) {
  return apiRequest<LoginChallengeResponseDto>("/api/auth/login/otp/resend", {
    method: "POST",
    body: { email, password },
  });
}

export function requestPasswordReset(email: string) {
  return apiRequest<MessageResponse>("/api/auth/password/forgot", {
    method: "POST",
    body: { email },
  });
}

export function resetPassword(email: string, otp: string, password: string) {
  return apiRequest<MessageResponse>("/api/auth/password/reset", {
    method: "POST",
    body: { email, otp, password },
  });
}

export function getProfile(token: string) {
  return apiRequest<UserProfileDto>("/api/auth/me", { token });
}

export function logout(token: string) {
  return apiRequest<void>("/api/auth/logout", { method: "POST", token });
}

export function deleteAccount(token: string) {
  return apiRequest<void>("/api/auth/me", { method: "DELETE", token });
}

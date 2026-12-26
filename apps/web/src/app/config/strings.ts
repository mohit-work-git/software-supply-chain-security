export const APP_STRINGS = {
  productName: "Supply Chain Security",
  bootLoading: "Loading Supply Chain Security",
  loading: "Loading",
  loadingPage: "Loading page",
  checkingSession: "Checking your session",
  dismiss: "Dismiss",
  showPassword: "Show password",
  hidePassword: "Hide password",
  switchToLightTheme: "Switch to light theme",
  switchToDarkTheme: "Switch to dark theme",
} as const;

export const AUTH_VALIDATION = {
  NAME_REQUIRED: "Name is required",
  EMAIL_INVALID: "Email is invalid",
  PASSWORD_REQUIRED: "Password is required",
  PASSWORD_TOO_SHORT: "Password must be at least 8 characters",
  OTP_FORMAT: "OTP must be a 6-digit code",
  PASSWORD_MISMATCH: "Passwords do not match",
} as const;

export const FIELD_STRINGS = {
  name: "Name",
  email: "Email",
  password: "Password",
  newPassword: "New password",
  confirmPassword: "Confirm password",
  oneTimeCode: "One-time code",
  oneTimeCodeHint: "Enter the 6-digit code sent to your email. It expires in 10 minutes.",
} as const;

export const ACTION_STRINGS = {
  continue: "Continue",
  signIn: "Sign in",
  signOut: "Sign out",
  cancel: "Cancel",
  retry: "Retry",
  resendCode: "Resend code",
  sendingCode: "Sending code",
  sendingCodeProgress: "Sending code…",
  verifyingCode: "Verifying code",
  verifying: "Verifying…",
  resendingCode: "Resending code",
  resending: "Resending…",
  backToSignIn: "Back to sign in",
} as const;

export const AUTH_LAYOUT_STRINGS = {
  headline: "Know what your npm project actually runs.",
  summary:
    "Import a manifest, resolve exact versions, and scan those versions against OSV. Findings stay attached to the project until a later scan clears them.",
  footnote: "Sign in with email and a one-time code.",
} as const;

export const SESSION_STRINGS = {
  unavailableTitle: "Unable to restore your session",
  unavailableDescription:
    "The app could not confirm your account. Retry, or sign in again.",
  retryingSession: "Retrying session",
  retrying: "Retrying…",
  signInAgain: "Sign in again",
} as const;

export const ERROR_STRINGS = {
  fallback: "Something went wrong. Try again.",
  network: "Unable to reach the server. Check your connection and try again.",
  serviceUnavailable: "The service is unavailable. Try again shortly.",
  serviceUnavailableShort: "The service is unavailable.",
  timeout: "The request took too long. Try again.",
  timeoutShort: "The request took too long.",
  unexpectedResponse: "The server returned an unexpected response.",
  unreachable: "Unable to reach the server.",
  rootMissing: "Root element was not found",
  invalidApiBaseUrl: "VITE_API_BASE_URL must be empty or an absolute URL",
  invalidEnvironment: "Invalid frontend environment configuration",
  sessionProviderMissing: "useSession must be used within SessionProvider",
} as const;

export function resendCodeIn(secondsRemaining: number): string {
  return `Resend code in ${secondsRemaining}s`;
}

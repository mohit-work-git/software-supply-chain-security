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

export const APP_VALIDATION = {
  NAME_REQUIRED: "Project name is required",
  EMAIL_REQUIRED: "Email is required",
  EMAIL_INVALID: "Email is invalid",
  INVITE_KEY_REQUIRED: "Invite key is required",
  FILE_REQUIRED: "Choose a JSON file",
  FILE_INVALID_JSON: "The file is not valid JSON",
  FILE_NOT_OBJECT: "The file must contain a JSON object",
  FILE_TOO_LARGE: "Each file must be 2 MB or smaller",
} as const;

export const AUTH_VALIDATION = {
  NAME_REQUIRED: "Name is required",
  EMAIL_REQUIRED: "Email is required",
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
  projectName: "Project name",
  contributorPermission: "Contributor package permission",
  inviteKey: "Invite key",
  packageJson: "package.json",
  packageLock: "package-lock.json",
  status: "Status",
  scope: "Scope",
  packageName: "Package name",
} as const;

export const ACTION_STRINGS = {
  continue: "Continue",
  signIn: "Sign in",
  signOut: "Sign out",
  cancel: "Cancel",
  retry: "Retry",
  backToProjects: "Back to projects",
  resendCode: "Resend code",
  sendingCode: "Sending code",
  sendingCodeProgress: "Sending code…",
  verifyingCode: "Verifying code",
  verifying: "Verifying…",
  resendingCode: "Resending code",
  resending: "Resending…",
  backToSignIn: "Back to sign in",
  previous: "Previous",
  next: "Next",
  save: "Save",
  copy: "Copy",
  copied: "Copied",
  applyFilters: "Apply filters",
  clearFilters: "Clear filters",
} as const;

export const NAV_STRINGS = {
  projects: "Projects",
  inbox: "Inbox",
  account: "Account",
  openMenu: "Open navigation",
  closeMenu: "Close navigation",
} as const;

export const PERMISSION_STRINGS = {
  CANNOT_MODIFY: "Contributors cannot change packages",
  APPROVAL_REQUIRED: "Contributor changes need approval",
  CAN_MODIFY: "Contributors can change packages",
} as const;

export const ROLE_STRINGS = {
  OWNER: "Owner",
  CONTRIBUTOR: "Contributor",
} as const;

export const FINDING_STATUS_STRINGS = {
  OPEN: "Open",
  IGNORED: "Ignored",
  FIXED: "Fixed",
  RESOLVED: "Resolved",
} as const;

export const SCOPE_STRINGS = {
  PROD: "Production",
  DEV: "Development",
} as const;

export const SCAN_STATUS_STRINGS = {
  SUCCESS: "Success",
  FAILED: "Failed",
} as const;

export const AUDIT_ACTION_STRINGS = {
  PROJECT_CREATED: "Project created",
  MANIFEST_IMPORTED: "Manifest imported",
  SCAN_COMPLETED: "Scan completed",
  SCAN_FAILED: "Scan failed",
  FINDING_IGNORED: "Finding ignored",
  FINDING_FIXED: "Finding marked fixed",
  FINDING_REOPENED: "Finding reopened",
  CONTRIBUTOR_INVITED: "Contributor invited",
  CONTRIBUTOR_REMOVED: "Contributor removed",
  PACKAGE_CHANGE_REQUESTED: "Package change requested",
  PACKAGE_CHANGE_APPROVED: "Package change approved",
  PACKAGE_CHANGE_REJECTED: "Package change rejected",
  PROJECT_RENAMED: "Project renamed",
  PROJECT_ARCHIVED: "Project archived",
  INVITE_KEY_ROTATED: "Invite key rotated",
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

export function pageStatus(page: number, total: number, limit: number): string {
  const lastPage = Math.max(1, Math.ceil(total / limit));
  return `Page ${page} of ${lastPage}`;
}

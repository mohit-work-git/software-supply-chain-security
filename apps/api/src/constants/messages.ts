export const ERROR_MESSAGES = {
  AUTHENTICATION_REQUIRED: "Authentication required",
  INVALID_TOKEN: "Invalid or expired token",
  ACCESS_DENIED: "You do not have access to this resource",
  PROJECT_NOT_FOUND: "Project not found",
  USER_NOT_FOUND: "User not found",
  FINDING_NOT_FOUND: "Finding not found",
  ALERT_NOT_FOUND: "Alert not found",
  APPROVAL_NOT_FOUND: "Approval not found",
  CONTRIBUTOR_NOT_FOUND: "Contributor account not found",
  MEMBERSHIP_NOT_FOUND: "Contributor not found",
  INVALID_INVITE_KEY: "Invite key is invalid",
  PROJECT_NAME_TAKEN: "A project with that name already exists",
  EMAIL_TAKEN: "Email is already registered",
  INVALID_CREDENTIALS: "Invalid email or password",
  INVALID_OTP: "Invalid or expired OTP",
  OWNER_ONLY: "Only the project owner can do this",
  OWNER_CANNOT_BE_REMOVED: "The project owner cannot be removed",
  OWNER_ALREADY_MEMBER: "The project owner is already a member",
  ALREADY_MEMBER: "You already belong to this project",
  ARCHIVED_PROJECT: "Archived projects cannot be changed",
  CONTRIBUTOR_CANNOT_MODIFY: "Contributors cannot modify packages on this project",
  CONTRIBUTOR_ALREADY_MEMBER: "That user already belongs to this project",
  FINDING_OWNER_ONLY: "Only the project owner can update a finding",
  FINDING_STATUS_LOCKED: "Resolved findings cannot be updated",
  APPROVAL_OWNER_ONLY: "Only the project owner can decide this approval",
  APPROVAL_ALREADY_DECIDED: "This approval has already been decided",
  CRON_SECRET_REQUIRED: "Cron secret required",
  EMAIL_DELIVERY_FAILED: "Could not send email",
  RATE_LIMITED: "Too many requests. Try again later",
  DATABASE_UNAVAILABLE: "Database is unavailable",
  INTERNAL_ERROR: "Something went wrong",
  UNIQUE_CONFLICT: "A record with those values already exists",
  INVALID_BODY: "Invalid body",
  INVALID_QUERY: "Invalid query",
  INVALID_PARAMS: "Invalid path parameters",
  REGISTRY_UNAVAILABLE: "npm registry lookup failed",
  OSV_SCAN_FAILED: "OSV scan failed",
  IDENTIFIER_MUST_BE_UUID: "Identifier must be a UUID",
  PACKAGE_CHANGE_PAYLOAD_INVALID: "Package change payload is not a JSON object",
  OSV_ADVISORY_MISSING_ID: "OSV advisory is missing an id",
  OSV_QUERYBATCH_FAILED: "OSV querybatch failed",
  OSV_QUERYBATCH_INVALID: "OSV querybatch returned an invalid payload",
  OSV_QUERYBATCH_RESULT_INVALID: "OSV querybatch result is invalid",
  OSV_VULNERABILITY_ENTRY_INVALID: "OSV vulnerability entry is invalid",
  MANIFEST_TOO_LARGE: "Manifest has too many packages",
  EMPTY_PACKAGE_NAME: "Dependency package name cannot be empty",
  INVALID_PACKAGE_NAME: "Dependency package name is invalid",
  INVALID_DEPENDENCY_VERSION: "Dependency version must be a non-empty string",
  INVALID_DEPENDENCY_BLOCK: "Dependencies must be an object",
  NULL_BYTE_NOT_ALLOWED: "Value cannot contain a null byte",
  CONFLICTING_DEPENDENCY_RANGES: "Production and development dependencies declare different versions",
  INVALID_JSON: "Request body contains invalid JSON",
  REQUEST_BODY_TOO_LARGE: "Request body is too large",
  UNSUPPORTED_BODY_ENCODING: "Request body encoding is not supported",
  INCORRECT_PASSWORD: "Incorrect password",
  REGISTRY_PAYLOAD_INVALID: "npm registry returned an invalid payload",
} as const;

export const HEALTH_STATUS = {
  OK: "ok",
  ERROR: "error",
  DATABASE_UP: "up",
  DATABASE_DOWN: "down",
} as const;

export function routeNotFoundMessage(method: string, path: string): string {
  return `No route for ${method} ${path}`;
}

export function osvAdvisoryHttpFailed(osvId: string, status: number): string {
  return `OSV advisory ${osvId} failed with HTTP ${status}`;
}

export function osvAdvisoryInvalidPayload(osvId: string): string {
  return `OSV advisory ${osvId} returned an invalid payload`;
}

export function osvQuerybatchHttpFailed(status: number): string {
  return `${ERROR_MESSAGES.OSV_QUERYBATCH_FAILED} with HTTP ${status}`;
}

export const JOB_STATUS = {
  OK: "ok",
} as const;

export const AUTH_MESSAGES = {
  OTP_SENT: "Enter the OTP sent to your email",
  RESET_CODE_SENT: "If that account exists, a reset code was sent",
  PASSWORD_UPDATED: "Password updated",
} as const;

export const LOG_MESSAGES = {
  API_LISTENING: "API listening",
  API_SHUTDOWN: "Shutting down API",
  UNHANDLED_ERROR: "Unhandled request error",
  EMAIL_LOGGED_ONLY: "SMTP is not configured; email notification logged only",
  EMAIL_FAILED_LOCAL: "SMTP delivery failed; email notification logged only",
  EMAIL_FAILED: "SMTP delivery failed",
  ALERT_EMAIL_FAILED: "Email notification failed",
  SCAN_FAILED: "Vulnerability scan failed",
  SCAN_NOTIFY_FAILED: "Scan completed but notification delivery failed",
  RESET_EMAIL_FAILED: "Password reset email failed",
  RESCAN_STARTED: "Scheduled rescan started",
  RESCAN_FAILED: "Scheduled rescan failed",
  REGISTRY_LOOKUP_FAILED: "npm registry lookup failed",
  INVITE_MIGRATION_FAILED: "Invite key migration failed",
  DATABASE_UNAVAILABLE: "Database health check failed",
} as const;

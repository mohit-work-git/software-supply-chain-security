export const API_PATHS = {
  HEALTH: "/api/health",
  AUTH: "/api/auth",
  PROJECTS: "/api/projects",
  FINDINGS: "/api/findings",
  ALERTS: "/api/alerts",
  APPROVALS: "/api/approvals",
  NOTIFICATIONS: "/api/notifications",
  JOBS: "/api/jobs",
} as const;

export const AUTH_ROUTES = {
  REGISTER: "/register",
  REGISTER_OTP: "/register/otp",
  REGISTER_OTP_RESEND: "/register/otp/resend",
  LOGIN: "/login",
  LOGIN_OTP: "/login/otp",
  LOGIN_OTP_RESEND: "/login/otp/resend",
  PASSWORD_FORGOT: "/password/forgot",
  PASSWORD_RESET: "/password/reset",
  LOGOUT: "/logout",
  ME: "/me",
} as const;

export const PROJECT_ROUTES = {
  ROOT: "/",
  IMPORT: "/import",
  JOIN: "/join",
  BY_ID: "/:projectId",
  CONTRIBUTORS: "/:projectId/contributors",
  CONTRIBUTOR_BY_ID: "/:projectId/contributors/:userId",
  INVITE_KEY: "/:projectId/invite-key",
  INVITE_KEY_ROTATE: "/:projectId/invite-key/rotate",
  INVITES: "/:projectId/invites",
  MANIFEST: "/:projectId/manifest",
  ARCHIVE: "/:projectId/archive",
  DEPENDENCIES: "/:projectId/dependencies",
  SCANS: "/:projectId/scans",
  AUDIT_LOGS: "/:projectId/audit-logs",
  FINDINGS: "/:projectId/findings",
} as const;

export const FINDING_ROUTES = {
  BY_ID: "/:findingId",
  EXPLAIN: "/:findingId/explain",
} as const;

export const ALERT_ROUTES = {
  ROOT: "/",
  MARK_READ: "/:alertId/read",
} as const;

export const APPROVAL_ROUTES = {
  APPROVE: "/:approvalId/approve",
  REJECT: "/:approvalId/reject",
} as const;

export const JOB_ROUTES = {
  RESCAN: "/rescan",
} as const;

export const NOTIFICATION_ROUTES = {
  ROOT: "/",
} as const;

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,
  SERVICE_UNAVAILABLE: 503,
} as const;

export const HTTP_HEADERS = {
  AUTHORIZATION: "authorization",
  CONTENT_TYPE: "content-type",
} as const;

export const BEARER_PREFIX = "Bearer ";
export const JSON_CONTENT_TYPE = "application/json";
export const JSON_BODY_LIMIT = "2mb";
export const SERVICE_NAME = "sscs-api";

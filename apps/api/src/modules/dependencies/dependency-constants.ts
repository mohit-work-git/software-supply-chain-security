import { PROJECT_VALIDATION } from "../projects/project-constants.js";

export const DEPENDENCY_VALIDATION = {
  NAME_REQUIRED: PROJECT_VALIDATION.NAME_REQUIRED,
} as const;

export const ALERT_TITLES = {
  unresolved: (packageName: string, declaredRange: string) =>
    `Could not resolve ${packageName} ${declaredRange}`,
  newAdvisory: (osvId: string) => `New advisory ${osvId} for a stored dependency`,
  returnedAdvisory: (osvId: string) =>
    `Advisory ${osvId} returned again for a stored dependency`,
  scanFailed: "Vulnerability scan failed",
  packageChangeApproved: (projectName: string) => `Package change approved for ${projectName}`,
  packageChangeRejected: (projectName: string) => `Package change rejected for ${projectName}`,
  packageChangeRequested: (requesterEmail: string) =>
    `${requesterEmail} requested a package.json change`,
} as const;

export const ALERT_EMAIL = {
  body: (title: string) => `${title}\n\nOpen the app to review this notification.`,
} as const;

export const PACKAGE_CHANGE_STATUS = {
  APPLIED: "APPLIED",
  PENDING: "PENDING",
} as const;

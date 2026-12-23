import type {
  ApprovalStatus,
  ContributorPackagePermission,
  DependencyScope,
  FindingStatus,
  MemberRole,
  ScanStatus,
} from "@sscs/shared";

const PERMISSION_LABELS: Record<ContributorPackagePermission, string> = {
  CANNOT_MODIFY: "Cannot modify packages",
  APPROVAL_REQUIRED: "Approval required",
  CAN_MODIFY: "Can modify packages",
};

const FINDING_STATUS_LABELS: Record<FindingStatus, string> = {
  OPEN: "Open",
  IGNORED: "Ignored",
  FIXED: "Fixed",
  RESOLVED: "Resolved",
};

const MEMBER_ROLE_LABELS: Record<MemberRole, string> = {
  OWNER: "Owner",
  CONTRIBUTOR: "Contributor",
};

const SCOPE_LABELS: Record<DependencyScope, string> = {
  PROD: "Production",
  DEV: "Development",
};

const SCAN_STATUS_LABELS: Record<ScanStatus, string> = {
  SUCCESS: "Succeeded",
  FAILED: "Failed",
};

const APPROVAL_STATUS_LABELS: Record<ApprovalStatus, string> = {
  PENDING: "Waiting for approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

const AUDIT_ACTION_LABELS: Record<string, string> = {
  PROJECT_CREATED: "Project created",
  MANIFEST_IMPORTED: "Manifest imported",
  SCAN_COMPLETED: "Scan completed",
  SCAN_FAILED: "Scan failed",
  FINDING_IGNORED: "Finding ignored",
  FINDING_FIXED: "Finding marked fixed",
  CONTRIBUTOR_INVITED: "Contributor invited",
  PACKAGE_CHANGE_REQUESTED: "Package change requested",
  PACKAGE_CHANGE_APPROVED: "Package change approved",
  PACKAGE_CHANGE_REJECTED: "Package change rejected",
};

export function permissionLabel(permission: ContributorPackagePermission) {
  return PERMISSION_LABELS[permission];
}

export function findingStatusLabel(status: FindingStatus) {
  return FINDING_STATUS_LABELS[status];
}

export function severityTone(severity: string | null) {
  const value = severity?.toUpperCase() ?? "";
  if (value === "CRITICAL" || value === "HIGH") {
    return "danger" as const;
  }
  if (value === "MEDIUM" || value === "MODERATE") {
    return "warning" as const;
  }
  if (value === "LOW") {
    return "success" as const;
  }
  return "neutral" as const;
}

export function permissionTone(permission: ContributorPackagePermission) {
  if (permission === "CANNOT_MODIFY") {
    return "permission-cannot";
  }
  if (permission === "CAN_MODIFY") {
    return "permission-modify";
  }
  return "permission-approval";
}

export function memberRoleLabel(role: MemberRole) {
  return MEMBER_ROLE_LABELS[role];
}

export function scopeLabel(scope: DependencyScope) {
  return SCOPE_LABELS[scope];
}

export function scanStatusLabel(status: ScanStatus) {
  return SCAN_STATUS_LABELS[status];
}

export function approvalStatusLabel(status: ApprovalStatus) {
  return APPROVAL_STATUS_LABELS[status];
}

export function auditActionLabel(action: string) {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

export function formatTimestamp(value: string) {
  return new Date(value).toLocaleString();
}

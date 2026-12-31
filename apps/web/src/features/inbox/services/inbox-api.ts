import { LONG_REQUEST_TIMEOUT_MS } from "@/app/config/constants";
import { DEFAULT_PAGE_LIMIT } from "@/app/config/constants";
import { apiRequest } from "@/services/api/api-client";
import { packageChangeApprovalSchema } from "@/features/projects/schemas/project-response-schemas";
import {
  alertSchema,
  approvedPackageChangeSchema,
  notificationInboxSchema,
} from "../schemas/inbox-response-schemas";

export type InboxPages = {
  alertsPage: number;
  approvalsPage: number;
};

export function listNotifications(pages: InboxPages) {
  const search = new URLSearchParams({
    alertsPage: String(pages.alertsPage),
    approvalsPage: String(pages.approvalsPage),
    limit: String(DEFAULT_PAGE_LIMIT),
  });
  return apiRequest(`/api/notifications?${search.toString()}`, notificationInboxSchema);
}

export function markAlertRead(alertId: string) {
  return apiRequest(`/api/alerts/${alertId}/read`, alertSchema, { method: "POST" });
}

export function approvePackageChange(approvalId: string) {
  return apiRequest(`/api/approvals/${approvalId}/approve`, approvedPackageChangeSchema, {
    method: "POST",
    timeoutMs: LONG_REQUEST_TIMEOUT_MS,
  });
}

export function rejectPackageChange(approvalId: string) {
  return apiRequest(`/api/approvals/${approvalId}/reject`, packageChangeApprovalSchema, {
    method: "POST",
  });
}

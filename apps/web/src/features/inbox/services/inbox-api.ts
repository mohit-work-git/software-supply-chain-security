import { LONG_REQUEST_TIMEOUT_MS } from "@/app/config/constants";
import { withPagination } from "@/lib/pagination-query";
import { apiRequest } from "@/services/api/api-client";
import { packageChangeApprovalSchema } from "@/features/projects/schemas/project-response-schemas";
import {
  alertSchema,
  approvedPackageChangeSchema,
  notificationInboxSchema,
} from "../schemas/inbox-response-schemas";

export function listNotifications(page: number) {
  return apiRequest(withPagination("/api/notifications", page), notificationInboxSchema);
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

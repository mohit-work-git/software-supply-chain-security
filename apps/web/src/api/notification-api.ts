import type { AlertDto, NotificationInboxDto } from "@sscs/shared";
import { apiRequest } from "./client";

export function listNotifications(token: string) {
  return apiRequest<NotificationInboxDto>("/api/notifications", { token });
}

export function listAlerts(token: string) {
  return apiRequest<AlertDto[]>("/api/alerts", { token });
}

export function markAlertRead(token: string, alertId: string) {
  return apiRequest(`/api/alerts/${alertId}/read`, { method: "POST", token });
}

export function approveChange(token: string, approvalId: string) {
  return apiRequest(`/api/approvals/${approvalId}/approve`, {
    method: "POST",
    token,
  });
}

export function rejectChange(token: string, approvalId: string) {
  return apiRequest(`/api/approvals/${approvalId}/reject`, {
    method: "POST",
    token,
  });
}

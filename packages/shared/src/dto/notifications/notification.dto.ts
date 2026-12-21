import type { AlertDto } from "../alerts/alert.dto.js";
import type { PackageChangeApprovalDto } from "../approvals/approval.dto.js";

export type NotificationInboxDto = {
  alerts: AlertDto[];
  approvals: PackageChangeApprovalDto[];
};

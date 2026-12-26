import type { AlertDto } from "../alerts/alert.dto.js";
import type { PackageChangeApprovalDto } from "../approvals/approval.dto.js";
import type { PaginatedDto } from "../pagination.dto.js";

export type NotificationInboxDto = {
  alerts: PaginatedDto<AlertDto>;
  approvals: PaginatedDto<PackageChangeApprovalDto>;
};

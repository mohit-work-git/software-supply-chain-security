import type { ApprovalStatus } from "../../enums/approval-status.js";

export type UpdateManifestRequestDto = {
  packageJson: Record<string, unknown>;
  packageLock?: Record<string, unknown>;
};

export type PackageChangeApprovalDto = {
  id: string;
  projectId: string;
  projectName: string;
  requesterId: string;
  requesterEmail: string;
  status: ApprovalStatus;
  createdAt: string;
  decidedAt: string | null;
};

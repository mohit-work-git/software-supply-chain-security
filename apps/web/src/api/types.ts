import type {
  FindingExplanationDto,
  PackageChangeApprovalDto,
  ScanRunDto,
} from "@sscs/shared";

export type ScanResult = {
  scanId: string;
  status: string;
  queried: number;
  newFindings: number;
};

export type ScanHistoryItem = ScanRunDto & {
  queried: number;
  newFindings: number;
};

export type AuditLogItem = {
  id: string;
  actorId: string;
  action: string;
  createdAt: string;
};

export type InviteKey = {
  projectId: string;
  projectName: string;
  inviteKey: string;
  expiresAt: string;
};

export type EmailedInvite = {
  projectId: string;
  email: string;
  inviteKey: string;
  expiresAt: string;
};

export type FindingExplanation = FindingExplanationDto & {
  fixNote?: string;
};

export type ManifestChangeResult = {
  status: string;
  approval?: PackageChangeApprovalDto;
  projectId?: string;
};

export type MessageResponse = {
  message: string;
};

import type {
  ContributorPackagePermission,
  DependencyDto,
  FindingDto,
  ImportProjectResponseDto,
  ProjectDto,
  ProjectMemberDto,
} from "@sscs/shared";
import { apiRequest } from "./client";
import type {
  AuditLogItem,
  EmailedInvite,
  InviteKey,
  ManifestChangeResult,
  ScanHistoryItem,
  ScanResult,
} from "./types";

export function listProjects(token: string) {
  return apiRequest<ProjectDto[]>("/api/projects", { token });
}

export function createProject(
  token: string,
  name: string,
  contributorPackagePermission: ContributorPackagePermission,
) {
  return apiRequest<ProjectDto>("/api/projects", {
    method: "POST",
    token,
    body: { name, contributorPackagePermission },
  });
}

export function importProject(
  token: string,
  input: {
    name: string;
    packageJson: Record<string, unknown>;
    packageLock?: Record<string, unknown>;
    contributorPackagePermission: ContributorPackagePermission;
  },
) {
  return apiRequest<ImportProjectResponseDto>("/api/projects/import", {
    method: "POST",
    token,
    body: input,
  });
}

export function joinProject(token: string, inviteKey: string) {
  return apiRequest("/api/projects/join", {
    method: "POST",
    token,
    body: { inviteKey },
  });
}

export function getProject(token: string, projectId: string) {
  return apiRequest<ProjectDto>(`/api/projects/${projectId}`, { token });
}

export function renameProject(token: string, projectId: string, name: string) {
  return apiRequest(`/api/projects/${projectId}`, {
    method: "PATCH",
    token,
    body: { name },
  });
}

export function deleteProject(token: string, projectId: string) {
  return apiRequest(`/api/projects/${projectId}`, { method: "DELETE", token });
}

export function archiveProject(token: string, projectId: string) {
  return apiRequest(`/api/projects/${projectId}/archive`, {
    method: "POST",
    token,
  });
}

export function listDependencies(token: string, projectId: string) {
  return apiRequest<DependencyDto[]>(`/api/projects/${projectId}/dependencies`, {
    token,
  });
}

export function listFindings(token: string, projectId: string) {
  return apiRequest<FindingDto[]>(`/api/projects/${projectId}/findings`, { token });
}

export function listScans(token: string, projectId: string) {
  return apiRequest<ScanHistoryItem[]>(`/api/projects/${projectId}/scans`, { token });
}

export function startScan(token: string, projectId: string) {
  return apiRequest<ScanResult>(`/api/projects/${projectId}/scans`, {
    method: "POST",
    token,
  });
}

export function listContributors(token: string, projectId: string) {
  return apiRequest<ProjectMemberDto[]>(`/api/projects/${projectId}/contributors`, {
    token,
  });
}

export function addContributor(token: string, projectId: string, email: string) {
  return apiRequest(`/api/projects/${projectId}/contributors`, {
    method: "POST",
    token,
    body: { email },
  });
}

export function removeContributor(token: string, projectId: string, userId: string) {
  return apiRequest(`/api/projects/${projectId}/contributors/${userId}`, {
    method: "DELETE",
    token,
  });
}

export function getInviteKey(token: string, projectId: string) {
  return apiRequest<InviteKey>(`/api/projects/${projectId}/invite-key`, { token });
}

export function rotateInviteKey(token: string, projectId: string) {
  return apiRequest<InviteKey>(`/api/projects/${projectId}/invite-key/rotate`, {
    method: "POST",
    token,
  });
}

export function emailInvite(token: string, projectId: string, email: string) {
  return apiRequest<EmailedInvite>(`/api/projects/${projectId}/invites`, {
    method: "POST",
    token,
    body: { email },
  });
}

export function updateManifest(
  token: string,
  projectId: string,
  packageJson: Record<string, unknown>,
  packageLock?: Record<string, unknown>,
) {
  return apiRequest<ManifestChangeResult>(`/api/projects/${projectId}/manifest`, {
    method: "PUT",
    token,
    body: packageLock ? { packageJson, packageLock } : { packageJson },
  });
}

export function listAuditLogs(token: string, projectId: string) {
  return apiRequest<AuditLogItem[]>(`/api/projects/${projectId}/audit-logs`, { token });
}

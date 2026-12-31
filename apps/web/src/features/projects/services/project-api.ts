import type {
  ContributorPackagePermission,
  CreateProjectRequestDto,
  UpdateFindingRequestDto,
  UpdateProjectRequestDto,
} from "@sscs/shared";
import { LONG_REQUEST_TIMEOUT_MS, MAX_PAGE_LIMIT } from "@/app/config/constants";
import { withPagination } from "@/lib/pagination-query";
import { apiRequest, apiRequestEmpty } from "@/services/api/api-client";
import {
  emailedInviteSchema,
  findingExplanationSchema,
  findingSchema,
  importProjectResponseSchema,
  inviteKeySchema,
  joinedProjectSchema,
  manifestChangeSchema,
  paginatedAuditLogsSchema,
  paginatedDependenciesSchema,
  paginatedFindingsSchema,
  paginatedMembersSchema,
  paginatedProjectsSchema,
  paginatedScansSchema,
  projectSchema,
  scanResultSchema,
} from "../schemas/project-response-schemas";

export type ImportProjectBody = {
  name: string;
  packageJson: Record<string, unknown>;
  packageLock?: Record<string, unknown>;
  contributorPackagePermission?: ContributorPackagePermission;
};

export type FindingListQuery = {
  page: number;
  status?: string;
  scope?: string;
  packageName?: string;
};

export function listProjects(page: number) {
  return apiRequest(withPagination("/api/projects", page), paginatedProjectsSchema);
}

export function createProject(body: CreateProjectRequestDto) {
  return apiRequest("/api/projects", projectSchema, { method: "POST", body });
}

export function importProject(body: ImportProjectBody) {
  return apiRequest("/api/projects/import", importProjectResponseSchema, {
    method: "POST",
    body,
    timeoutMs: LONG_REQUEST_TIMEOUT_MS,
  });
}

export function joinProject(body: { inviteKey: string }) {
  return apiRequest("/api/projects/join", joinedProjectSchema, { method: "POST", body });
}

export function getProject(projectId: string) {
  return apiRequest(`/api/projects/${projectId}`, projectSchema);
}

export function renameProject(projectId: string, body: UpdateProjectRequestDto) {
  return apiRequest(`/api/projects/${projectId}`, projectSchema, {
    method: "PATCH",
    body,
  });
}

export function deleteProject(projectId: string) {
  return apiRequestEmpty(`/api/projects/${projectId}`, { method: "DELETE" });
}

export function archiveProject(projectId: string) {
  return apiRequest(`/api/projects/${projectId}/archive`, projectSchema, {
    method: "POST",
  });
}

export function listMembers(projectId: string, page: number, limit?: number) {
  return apiRequest(
    withPagination(`/api/projects/${projectId}/contributors`, page, limit),
    paginatedMembersSchema,
  );
}

export function listMembersForLookup(projectId: string) {
  return listMembers(projectId, 1, MAX_PAGE_LIMIT);
}

export function inviteContributor(projectId: string, body: { email: string }) {
  return apiRequest(`/api/projects/${projectId}/invites`, emailedInviteSchema, {
    method: "POST",
    body,
  });
}

export function removeContributor(projectId: string, userId: string) {
  return apiRequestEmpty(`/api/projects/${projectId}/contributors/${userId}`, {
    method: "DELETE",
  });
}

export function getInviteKey(projectId: string) {
  return apiRequest(`/api/projects/${projectId}/invite-key`, inviteKeySchema);
}

export function rotateInviteKey(projectId: string) {
  return apiRequest(`/api/projects/${projectId}/invite-key/rotate`, inviteKeySchema, {
    method: "POST",
  });
}

export function updateManifest(
  projectId: string,
  body: { packageJson: Record<string, unknown>; packageLock?: Record<string, unknown> },
) {
  return apiRequest(`/api/projects/${projectId}/manifest`, manifestChangeSchema, {
    method: "PUT",
    body,
    timeoutMs: LONG_REQUEST_TIMEOUT_MS,
  });
}

export function listDependencies(projectId: string, page: number) {
  return apiRequest(
    withPagination(`/api/projects/${projectId}/dependencies`, page),
    paginatedDependenciesSchema,
  );
}

export function listScans(projectId: string, page: number) {
  return apiRequest(
    withPagination(`/api/projects/${projectId}/scans`, page),
    paginatedScansSchema,
  );
}

export function startScan(projectId: string) {
  return apiRequest(`/api/projects/${projectId}/scans`, scanResultSchema, {
    method: "POST",
    timeoutMs: LONG_REQUEST_TIMEOUT_MS,
  });
}

export function listAuditLogs(projectId: string, page: number) {
  return apiRequest(
    withPagination(`/api/projects/${projectId}/audit-logs`, page),
    paginatedAuditLogsSchema,
  );
}

export function listFindings(projectId: string, query: FindingListQuery) {
  const search = new URLSearchParams({ page: String(query.page) });
  if (query.status) {
    search.set("status", query.status);
  }
  if (query.scope) {
    search.set("scope", query.scope);
  }
  if (query.packageName) {
    search.set("packageName", query.packageName);
  }
  return apiRequest(
    `/api/projects/${projectId}/findings?${search.toString()}`,
    paginatedFindingsSchema,
  );
}

export function updateFinding(findingId: string, status: UpdateFindingRequestDto["status"]) {
  return apiRequest(`/api/findings/${findingId}`, findingSchema, {
    method: "PATCH",
    body: { status },
  });
}

export function explainFinding(findingId: string) {
  return apiRequest(`/api/findings/${findingId}/explain`, findingExplanationSchema, {
    method: "POST",
    timeoutMs: LONG_REQUEST_TIMEOUT_MS,
  });
}

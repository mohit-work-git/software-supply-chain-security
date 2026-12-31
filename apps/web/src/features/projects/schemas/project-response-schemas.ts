import { z } from "zod";

const permissionSchema = z.enum(["CANNOT_MODIFY", "APPROVAL_REQUIRED", "CAN_MODIFY"]);
const memberRoleSchema = z.enum(["OWNER", "CONTRIBUTOR"]);
const scopeSchema = z.enum(["PROD", "DEV"]);
const findingStatusSchema = z.enum(["OPEN", "IGNORED", "FIXED", "RESOLVED"]);
const scanStatusSchema = z.enum(["SUCCESS", "FAILED"]);
const approvalStatusSchema = z.enum(["PENDING", "APPROVED", "REJECTED"]);

function paginated<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    page: z.number(),
    limit: z.number(),
    total: z.number(),
  });
}

export const projectSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  ecosystem: z.literal("NPM"),
  archived: z.boolean(),
  contributorPackagePermission: permissionSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const paginatedProjectsSchema = paginated(projectSchema);

export const projectMemberSchema = z.object({
  userId: z.string().min(1),
  name: z.string(),
  email: z.string().email(),
  role: memberRoleSchema,
});

export const paginatedMembersSchema = paginated(projectMemberSchema);

export const joinedProjectSchema = z.object({
  projectId: z.string().min(1),
  userId: z.string().min(1),
  role: memberRoleSchema,
});

export const inviteKeySchema = z.object({
  projectId: z.string().min(1),
  projectName: z.string(),
  inviteKey: z.string().min(1),
  expiresAt: z.string(),
});

export const emailedInviteSchema = z.object({
  projectId: z.string().min(1),
  email: z.string().email(),
  inviteKey: z.string().min(1),
  expiresAt: z.string(),
});

export const importProjectResponseSchema = z.object({
  projectId: z.string().min(1),
  imported: z.number(),
  resolved: z.number(),
  unresolved: z.number(),
  scanId: z.string().nullable(),
});

export const dependencySchema = z.object({
  id: z.string().min(1),
  packageName: z.string(),
  installPath: z.string(),
  scope: scopeSchema,
  declaredRange: z.string(),
  resolvedVersion: z.string().nullable(),
  source: z.enum(["LOCKFILE", "REGISTRY"]).nullable(),
  resolutionStatus: z.enum(["RESOLVED", "UNRESOLVED"]),
});

export const paginatedDependenciesSchema = paginated(dependencySchema);

export const scanRunSchema = z.object({
  id: z.string().min(1),
  status: scanStatusSchema,
  startedAt: z.string(),
  finishedAt: z.string().nullable(),
  error: z.string().nullable(),
  queried: z.number(),
  newFindings: z.number(),
});

export const paginatedScansSchema = paginated(scanRunSchema);

export const scanResultSchema = z.object({
  scanId: z.string().min(1),
  status: scanStatusSchema,
  queried: z.number(),
  newFindings: z.number(),
});

export const findingSchema = z.object({
  id: z.string().min(1),
  dependencyId: z.string().min(1),
  packageName: z.string(),
  scope: scopeSchema,
  installedVersion: z.string(),
  osvId: z.string(),
  summary: z.string(),
  aliases: z.array(z.string()),
  severity: z.string().nullable(),
  fixedVersion: z.string().nullable(),
  status: findingStatusSchema,
  firstSeen: z.string(),
  lastSeen: z.string(),
});

export const findingExplanationSchema = z.object({
  description: z.string(),
  impact: z.string(),
  remediation: z.string(),
  codeExample: z.string(),
  model: z.string(),
  generatedAt: z.string(),
});

export const paginatedFindingsSchema = paginated(findingSchema);

export const auditLogSchema = z.object({
  id: z.string().min(1),
  actorId: z.string().min(1),
  action: z.string(),
  createdAt: z.string(),
});

export const paginatedAuditLogsSchema = paginated(auditLogSchema);

export const packageChangeApprovalSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  projectName: z.string(),
  requesterId: z.string().min(1),
  requesterEmail: z.string().email(),
  status: approvalStatusSchema,
  createdAt: z.string(),
  decidedAt: z.string().nullable(),
});

export const appliedManifestSchema = z.object({
  status: z.literal("APPLIED"),
  projectId: z.string().min(1),
  imported: z.number(),
  resolved: z.number(),
  unresolved: z.number(),
  scanId: z.string().nullable(),
});

export const pendingManifestSchema = z.object({
  status: z.literal("PENDING"),
  approval: packageChangeApprovalSchema,
});

export const manifestChangeSchema = z.union([
  appliedManifestSchema,
  pendingManifestSchema,
]);

export type Project = z.infer<typeof projectSchema>;
export type ProjectMember = z.infer<typeof projectMemberSchema>;
export type Finding = z.infer<typeof findingSchema>;
export type Dependency = z.infer<typeof dependencySchema>;
export type ScanRun = z.infer<typeof scanRunSchema>;
export type AuditLog = z.infer<typeof auditLogSchema>;
export type InviteKey = z.infer<typeof inviteKeySchema>;
export type PackageChangeApproval = z.infer<typeof packageChangeApprovalSchema>;

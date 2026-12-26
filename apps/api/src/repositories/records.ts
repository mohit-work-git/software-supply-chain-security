import type {
  ApprovalStatus,
  ContributorPackagePermission,
  DependencyScope,
  DependencySource,
  Ecosystem,
  FindingStatus,
  MemberRole,
  ResolutionStatus,
} from "@sscs/shared";

export type UserRecord = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  tokenVersion: number;
  createdAt: Date;
};

export type ProjectRecord = {
  id: string;
  ownerId: string;
  name: string;
  ecosystem: Ecosystem;
  archived: boolean;
  contributorPackagePermission: ContributorPackagePermission;
  createdAt: Date;
  updatedAt: Date;
};

export type ProjectWithOwner = ProjectRecord & {
  owner: { id: string; email: string };
};

export type MembershipRecord = {
  role: MemberRole;
  project: ProjectRecord;
};

export type ActiveProjectRecord = {
  id: string;
  ownerId: string;
};

export type DependencyRecord = {
  id: string;
  projectId: string;
  packageName: string;
  installPath: string;
  scope: DependencyScope;
  declaredRange: string;
  resolvedVersion: string | null;
  source: DependencySource | null;
  resolutionStatus: ResolutionStatus;
};

export type ResolvedDependencyRecord = DependencyRecord & {
  resolvedVersion: string;
};

export type StoredAdvisoryRecord = {
  id: string;
  osvId: string;
};

export type FindingDetails = {
  id: string;
  status: FindingStatus;
  firstSeen: Date;
  lastSeen: Date;
  dependency: {
    id: string;
    projectId: string;
    packageName: string;
    scope: DependencyScope;
    resolvedVersion: string | null;
  };
  advisory: {
    osvId: string;
    summary: string;
    aliases: string[];
    severity: string | null;
    fixedVersion: string | null;
  };
};

export type ScanFindingRecord = {
  id: string;
  dependencyId: string;
  advisoryId: string;
  osvId: string;
  status: FindingStatus;
};

export type NewOpenFinding = {
  dependencyId: string;
  advisoryId: string;
  seenAt: Date;
};

export type CreatedFindingRecord = {
  id: string;
  dependencyId: string;
  advisoryId: string;
};

export type FindingListFilters = {
  status?: FindingStatus;
  scope?: DependencyScope;
  packageName?: string;
};

export type ScanRunRecord = { id: string };

export type ScanRunDetails = {
  id: string;
  status: string;
  startedAt: Date;
  finishedAt: Date | null;
  error: string | null;
  queried: number;
  newFindings: number;
};

export type AuditLogRecord = {
  id: string;
  actorId: string;
  action: string;
  createdAt: Date;
};

export type ProjectMemberRecord = {
  userId: string;
  name: string;
  email: string;
  role: MemberRole;
};

export type AlertRecord = {
  id: string;
  userId: string;
  findingId: string | null;
  channel: string;
  title: string;
  createdAt: Date;
  readAt: Date | null;
};

export type PackageChangeRecord = {
  id: string;
  projectId: string;
  requesterId: string;
  status: ApprovalStatus;
  createdAt: Date;
  decidedAt: Date | null;
  packageJson: Record<string, unknown>;
  packageLock: Record<string, unknown> | null;
  project: { name: string; ownerId: string };
  requester: { email: string };
};

export type CreatedPackageChangeRecord = PackageChangeRecord & {
  project: PackageChangeRecord["project"] & {
    owner: { email: string };
  };
};

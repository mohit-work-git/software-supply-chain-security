import type {
  ApprovalStatus,
  ContributorPackagePermission,
  DependencyScope,
  DependencySource,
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
  ecosystem: string;
  archived: boolean;
  contributorPackagePermission: (typeof ContributorPackagePermission)[keyof typeof ContributorPackagePermission];
  createdAt: Date;
  updatedAt: Date;
};

export type ProjectWithOwner = ProjectRecord & {
  owner: { id: string; email: string };
};

export type MembershipRecord = {
  role: (typeof MemberRole)[keyof typeof MemberRole];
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
  scope: (typeof DependencyScope)[keyof typeof DependencyScope];
  declaredRange: string;
  resolvedVersion: string | null;
  source: (typeof DependencySource)[keyof typeof DependencySource] | null;
  resolutionStatus: (typeof ResolutionStatus)[keyof typeof ResolutionStatus];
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
  status: (typeof FindingStatus)[keyof typeof FindingStatus];
  firstSeen: Date;
  lastSeen: Date;
  dependency: {
    id: string;
    projectId: string;
    packageName: string;
    scope: (typeof DependencyScope)[keyof typeof DependencyScope];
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

export type FindingWithProject = FindingDetails & {
  dependency: FindingDetails["dependency"] & {
    project: { name: string };
  };
};

export type OpenFindingRecord = {
  id: string;
  osvId: string;
};

export type FindingListFilters = {
  status?: (typeof FindingStatus)[keyof typeof FindingStatus];
  scope?: (typeof DependencyScope)[keyof typeof DependencyScope];
  packageName?: string;
};

export type ScanRunRecord = {
  id: string;
};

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
  role: string;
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
  status: (typeof ApprovalStatus)[keyof typeof ApprovalStatus];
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

export type InventoryProject = {
  name: string;
  dependencies: Array<{
    packageName: string;
    resolvedVersion: string | null;
    openFindings: Array<{
      osvId: string;
      summary: string;
    }>;
  }>;
};

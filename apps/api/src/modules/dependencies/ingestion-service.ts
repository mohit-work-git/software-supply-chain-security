import type { PrismaClient } from "../../db/prisma-client.js";
import {
  AuditAction,
  ContributorPackagePermission,
  ResolutionStatus,
} from "@sscs/shared";
import {
  ERROR_MESSAGES,
  OUTBOUND_CONCURRENCY,
} from "../../constants/index.js";
import { mapWithConcurrency } from "../../http/map-with-concurrency.js";
import { withTransaction } from "../../db/transaction.js";
import { ConflictError, ForbiddenError, NotFoundError } from "../../errors/app-error.js";
import {
  toPageSlice,
  toPaginated,
  type PaginationQuery,
} from "../../http/pagination.js";
import type { AppRepositories } from "../../repositories/create-prisma-repositories.js";
import type { DependencyRepository } from "../../repositories/dependency-repository.js";
import type { DependencyRecord } from "../../repositories/records.js";
import type { ProjectRepository } from "../../repositories/project-repository.js";
import type { AlertService } from "../alerts/alert-service.js";
import type { VulnerabilityScanService } from "../scans/scan-service.js";
import { ALERT_TITLES } from "./dependency-constants.js";
import { readValidatedManifest } from "./lockfile-graph.js";
import type { ParsedDependency } from "./manifest-parser.js";
import { withProjectWriteLock } from "./project-write-lock.js";
import type { VersionResolutionService } from "./version-resolution-service.js";

const NODE_MODULES_PREFIX = "node_modules/";

export type ManifestImport = {
  imported: number;
  resolved: number;
  unresolved: number;
  scanId: string;
};

export type PersistManifestResult = {
  imported: number;
  resolved: number;
  unresolved: number;
  alerts: UnresolvedAlert[];
};

type ImportManifestInput = {
  name: string;
  packageJson: Record<string, unknown>;
  packageLock?: Record<string, unknown>;
  contributorPackagePermission?: ContributorPackagePermission;
};

export type ApplyManifestInput = {
  projectId: string;
  actorId: string;
  packageJson: Record<string, unknown>;
  packageLock?: Record<string, unknown>;
};

type ProjectOwner = {
  id: string;
  email: string;
};

export type PreparedManifest = {
  projectId: string;
  actorId: string;
  owner: ProjectOwner;
  parsed: ParsedDependency[];
  resolvedDependencies: Array<{
    dependency: ParsedDependency;
    resolution: Awaited<ReturnType<VersionResolutionService["resolve"]>>;
  }>;
};

export type UnresolvedAlert = {
  userId: string;
  email: string;
  title: string;
};

export type DependencyIngestionDependencies = {
  prisma: PrismaClient;
  projects: ProjectRepository;
  dependencies: DependencyRepository;
  versionResolution: VersionResolutionService;
  scanService: VulnerabilityScanService;
  alertService: AlertService;
};

export class DependencyIngestionService {
  constructor(private readonly deps: DependencyIngestionDependencies) {}

  async importManifest(ownerId: string, input: ImportManifestInput) {
    const parsed = readValidatedManifest(input.packageJson, input.packageLock);
    const existing = await this.deps.projects.findByOwnerAndName(ownerId, input.name);
    if (existing.found) {
      throw new ConflictError(ERROR_MESSAGES.PROJECT_NAME_TAKEN);
    }

    const resolvedDependencies = await this.resolveAll(parsed, input.packageLock);
    const created = await withTransaction(this.deps.prisma, async (repositories) => {
      const project = await repositories.projects.createWithOwnerMembership({
        ownerId,
        name: input.name,
        contributorPackagePermission:
          input.contributorPackagePermission ?? ContributorPackagePermission.CANNOT_MODIFY,
      });
      await repositories.auditLogs.record(project.id, ownerId, AuditAction.PROJECT_CREATED);
      const projectWithOwner = await repositories.projects.findByIdWithOwner(project.id);
      if (!projectWithOwner.found) {
        throw new NotFoundError(ERROR_MESSAGES.PROJECT_NOT_FOUND);
      }
      const persisted = await this.storePreparedManifest(
        {
          projectId: project.id,
          actorId: ownerId,
          owner: projectWithOwner.record.owner,
          parsed,
          resolvedDependencies,
        },
        repositories,
      );
      return { projectId: project.id, persisted };
    });
    const result = await this.finishManifest(created.projectId, ownerId, created.persisted);
    return { projectId: created.projectId, ...result };
  }

  async applyManifest(input: ApplyManifestInput): Promise<ManifestImport> {
    return withProjectWriteLock(input.projectId, async () => {
      const persisted = await this.persistManifest(input);
      return this.finishManifest(input.projectId, input.actorId, persisted);
    });
  }

  private async finishManifest(
    projectId: string,
    actorId: string,
    persisted: PersistManifestResult,
  ): Promise<ManifestImport> {
    await this.notifyUnresolved(persisted.alerts);
    const scan = await this.deps.scanService.scanProject(projectId, actorId);
    return {
      imported: persisted.imported,
      resolved: persisted.resolved,
      unresolved: persisted.unresolved,
      scanId: scan.scanId,
    };
  }

  async persistManifest(input: ApplyManifestInput): Promise<PersistManifestResult> {
    const prepared = await this.prepareManifest(input);
    return this.storePreparedManifest(prepared);
  }

  async prepareManifest(input: ApplyManifestInput): Promise<PreparedManifest> {
    const projectLookup = await this.deps.projects.findByIdWithOwner(input.projectId);
    if (!projectLookup.found) {
      throw new NotFoundError(ERROR_MESSAGES.PROJECT_NOT_FOUND);
    }
    if (projectLookup.record.archived) {
      throw new ForbiddenError(ERROR_MESSAGES.ARCHIVED_PROJECT);
    }

    const parsed = readValidatedManifest(input.packageJson, input.packageLock);
    return {
      projectId: projectLookup.record.id,
      actorId: input.actorId,
      owner: projectLookup.record.owner,
      parsed,
      resolvedDependencies: await this.resolveAll(parsed, input.packageLock),
    };
  }

  async storePreparedManifest(
    prepared: PreparedManifest,
    repositories?: Pick<AppRepositories, "dependencies" | "auditLogs">,
  ): Promise<PersistManifestResult> {
    const persist = async (repos: Pick<AppRepositories, "dependencies" | "auditLogs">) =>
      this.storeResolvedDependencies({
        projectId: prepared.projectId,
        actorId: prepared.actorId,
        owner: prepared.owner,
        resolvedDependencies: prepared.resolvedDependencies,
        repositories: repos,
      });

    const stored = repositories
      ? await persist(repositories)
      : await withTransaction(this.deps.prisma, persist);

    return {
      imported: prepared.parsed.length,
      resolved: stored.resolved,
      unresolved: stored.unresolved,
      alerts: stored.alerts,
    };
  }

  async notifyUnresolved(alerts: UnresolvedAlert[]) {
    for (const alert of alerts) {
      await this.deps.alertService.notifyUnresolved(alert);
    }
  }

  async listCurrent(projectId: string, query: PaginationQuery) {
    const page = await this.deps.dependencies.listCurrentPage(projectId, toPageSlice(query));
    return toPaginated(
      {
        items: page.items.map((dependency) => ({
          id: dependency.id,
          packageName: dependency.packageName,
          installPath: dependency.installPath,
          scope: dependency.scope,
          declaredRange: dependency.declaredRange,
          resolvedVersion: dependency.resolvedVersion,
          source: dependency.source,
          resolutionStatus: dependency.resolutionStatus,
        })),
        total: page.total,
      },
      query,
    );
  }

  private async resolveAll(
    parsed: ParsedDependency[],
    packageLock?: Record<string, unknown>,
  ) {
    return mapWithConcurrency(parsed, OUTBOUND_CONCURRENCY, async (dependency) => ({
      dependency,
      resolution: await this.deps.versionResolution.resolve({
        packageName: dependency.packageName,
        declaredRange: dependency.declaredRange,
        packageLock,
        installPath: dependency.installPath,
      }),
    }));
  }

  private async storeResolvedDependencies(input: {
    projectId: string;
    actorId: string;
    owner: ProjectOwner;
    resolvedDependencies: Array<{
      dependency: ParsedDependency;
      resolution: Awaited<ReturnType<VersionResolutionService["resolve"]>>;
    }>;
    repositories: Pick<AppRepositories, "dependencies" | "auditLogs">;
  }) {
    const current = await input.repositories.dependencies.listCurrent(input.projectId);
    const keptIds: string[] = [];
    const incomingPaths = new Set(
      input.resolvedDependencies.map((item) => item.dependency.installPath),
    );
    const alerts: UnresolvedAlert[] = [];
    let resolved = 0;
    let unresolved = 0;

    for (const item of input.resolvedDependencies) {
      const saved = await this.storeOneDependency({
        projectId: input.projectId,
        owner: input.owner,
        item,
        current,
        incomingPaths,
        dependencies: input.repositories.dependencies,
      });
      keptIds.push(saved.id);
      if (saved.resolved) {
        resolved += 1;
      } else {
        unresolved += 1;
        if (saved.alert) {
          alerts.push(saved.alert);
        }
      }
    }

    await input.repositories.dependencies.markMissingAsHistorical(input.projectId, keptIds);
    await input.repositories.auditLogs.record(
      input.projectId,
      input.actorId,
      AuditAction.MANIFEST_IMPORTED,
    );
    return { resolved, unresolved, alerts };
  }

  private async storeOneDependency(input: {
    projectId: string;
    owner: ProjectOwner;
    item: {
      dependency: ParsedDependency;
      resolution: Awaited<ReturnType<VersionResolutionService["resolve"]>>;
    };
    current: DependencyRecord[];
    incomingPaths: Set<string>;
    dependencies: DependencyRepository;
  }) {
    const storedDependency = {
      projectId: input.projectId,
      packageName: input.item.dependency.packageName,
      installPath: input.item.dependency.installPath,
      scope: input.item.dependency.scope,
      declaredRange: input.item.dependency.declaredRange,
      resolvedVersion: input.item.resolution.resolvedVersion,
      source: input.item.resolution.source,
      resolutionStatus: input.item.resolution.resolutionStatus,
    };
    const existing = findExistingDependency(
      input.item.dependency,
      input.current,
      input.incomingPaths,
    );
    const saved = existing
      ? await input.dependencies.updateCurrent(existing.id, storedDependency)
      : await input.dependencies.createCurrent(storedDependency);

    if (input.item.resolution.resolutionStatus === ResolutionStatus.RESOLVED) {
      return { id: saved.id, resolved: true, alert: null };
    }

    const wasAlreadyUnresolved = existing?.resolutionStatus === ResolutionStatus.UNRESOLVED;
    return {
      id: saved.id,
      resolved: false,
      alert: wasAlreadyUnresolved
        ? null
        : {
            userId: input.owner.id,
            email: input.owner.email,
            title: ALERT_TITLES.unresolved(
              input.item.dependency.packageName,
              input.item.dependency.declaredRange,
            ),
          },
    };
  }
}

function findExistingDependency(
  dependency: ParsedDependency,
  current: DependencyRecord[],
  incomingPaths: Set<string>,
): DependencyRecord | undefined {
  const exact = current.find((candidate) => candidate.installPath === dependency.installPath);
  if (exact) {
    return exact;
  }

  // Adding or removing a lockfile changes the stored path of a top-level package.
  const lockfilePath = `${NODE_MODULES_PREFIX}${dependency.packageName}`;
  const isTopLevel =
    dependency.installPath === dependency.packageName || dependency.installPath === lockfilePath;
  if (!isTopLevel) {
    return undefined;
  }
  return current.find(
    (candidate) =>
      candidate.packageName === dependency.packageName &&
      (candidate.installPath === dependency.packageName || candidate.installPath === lockfilePath) &&
      !incomingPaths.has(candidate.installPath),
  );
}

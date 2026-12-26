import type { PrismaClient } from "../../db/prisma-client.js";
import {
  AuditAction,
  ContributorPackagePermission,
  ResolutionStatus,
} from "@sscs/shared";
import {
  ERROR_MESSAGES,
  MAX_MANIFEST_DEPENDENCIES,
  OUTBOUND_CONCURRENCY,
} from "../../constants/index.js";
import { mapWithConcurrency } from "../../http/map-with-concurrency.js";
import { withTransaction } from "../../db/transaction.js";
import { ForbiddenError, NotFoundError, ValidationError } from "../../errors/app-error.js";
import {
  toPageSlice,
  toPaginated,
  type PaginationQuery,
} from "../../http/pagination.js";
import type { AppRepositories } from "../../repositories/create-prisma-repositories.js";
import type { DependencyRepository } from "../../repositories/dependency-repository.js";
import type { ProjectRepository } from "../../repositories/project-repository.js";
import type { AlertService } from "../alerts/alert-service.js";
import type { AuditService } from "../audit/audit-service.js";
import type { VulnerabilityScanService } from "../scans/scan-service.js";
import { ALERT_TITLES } from "./dependency-constants.js";
import { collectManifestDependencies } from "./lockfile-graph.js";
import { parseManifest, type ParsedDependency } from "./manifest-parser.js";
import type { VersionResolutionService } from "./version-resolution-service.js";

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
  auditService: AuditService;
};

export class DependencyIngestionService {
  constructor(private readonly deps: DependencyIngestionDependencies) {}

  async importManifest(ownerId: string, input: ImportManifestInput) {
    const project = await this.findOrCreateProject({
      ownerId,
      name: input.name,
      contributorPackagePermission:
        input.contributorPackagePermission ?? ContributorPackagePermission.CANNOT_MODIFY,
    });
    const result = await this.applyManifest({
      projectId: project.id,
      actorId: ownerId,
      packageJson: input.packageJson,
      packageLock: input.packageLock,
    });
    return { projectId: project.id, ...result };
  }

  async applyManifest(input: ApplyManifestInput): Promise<ManifestImport> {
    const persisted = await this.persistManifest(input);
    await this.notifyUnresolved(persisted.alerts);
    const scan = await this.deps.scanService.scanProject(input.projectId, input.actorId);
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

    const parsed = collectManifestDependencies(parseManifest(input.packageJson), input.packageLock);
    if (parsed.length > MAX_MANIFEST_DEPENDENCIES) {
      throw new ValidationError(ERROR_MESSAGES.MANIFEST_TOO_LARGE);
    }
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
    const alerts: UnresolvedAlert[] = [];
    let resolved = 0;
    let unresolved = 0;

    for (const item of input.resolvedDependencies) {
      const saved = await this.storeOneDependency({
        projectId: input.projectId,
        owner: input.owner,
        item,
        current,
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
    current: Array<{
      id: string;
      installPath: string;
      resolutionStatus: string;
    }>;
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
    const existing = input.current.find(
      (candidate) => candidate.installPath === input.item.dependency.installPath,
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

  private async findOrCreateProject(input: {
    ownerId: string;
    name: string;
    contributorPackagePermission: ContributorPackagePermission;
  }) {
    const existing = await this.deps.projects.findByOwnerAndName(input.ownerId, input.name);
    if (existing.found) {
      if (existing.record.archived) {
        throw new ForbiddenError(ERROR_MESSAGES.ARCHIVED_PROJECT);
      }
      return existing.record;
    }

    const project = await this.deps.projects.createWithOwnerMembership(input);
    await this.deps.auditService.record(project.id, input.ownerId, AuditAction.PROJECT_CREATED);
    return project;
  }
}

import {
  AuditAction,
  ContributorPackagePermission,
  ResolutionStatus,
} from "@sscs/shared";
import { NotFoundError } from "../../errors/app-error.js";
import type { DependencyRepository } from "../../repositories/dependency-repository.js";
import type { ProjectRepository } from "../../repositories/project-repository.js";
import type { AlertService } from "../alerts/alert-service.js";
import type { AuditService } from "../audit/audit-service.js";
import type { VulnerabilityScanService } from "../scans/scan-service.js";
import { parseManifest, type ParsedDependency } from "./manifest-parser.js";
import type { VersionResolutionService } from "./version-resolution-service.js";

type ManifestImport = {
  imported: number;
  resolved: number;
  unresolved: number;
  scanId: string;
};

type ImportManifestInput = {
  name: string;
  packageJson: Record<string, unknown>;
  packageLock?: Record<string, unknown>;
  contributorPackagePermission?: ContributorPackagePermission;
};

type ApplyManifestInput = {
  projectId: string;
  actorId: string;
  packageJson: Record<string, unknown>;
  packageLock?: Record<string, unknown>;
};

type ProjectOwner = {
  id: string;
  email: string;
};

export type DependencyIngestionDependencies = {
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
    const { projectId, actorId, packageJson, packageLock } = input;
    const projectLookup = await this.deps.projects.findByIdWithOwner(projectId);

    if (!projectLookup.found) {
      throw new NotFoundError("Project not found");
    }

    const parsed = parseManifest(packageJson);
    const counts = await this.storeDependencies({
      projectId: projectLookup.record.id,
      owner: projectLookup.record.owner,
      parsed,
      packageLock,
    });

    await this.deps.auditService.record(projectId, actorId, AuditAction.MANIFEST_IMPORTED);
    const scan = await this.deps.scanService.scanProject(projectId, actorId);

    return {
      imported: parsed.length,
      resolved: counts.resolved,
      unresolved: counts.unresolved,
      scanId: scan.scanId,
    };
  }

  async listCurrent(projectId: string) {
    const dependencies = await this.deps.dependencies.listCurrent(projectId);

    return dependencies.map((dependency) => ({
      id: dependency.id,
      packageName: dependency.packageName,
      scope: dependency.scope,
      declaredRange: dependency.declaredRange,
      resolvedVersion: dependency.resolvedVersion,
      source: dependency.source,
      resolutionStatus: dependency.resolutionStatus,
    }));
  }

  private async storeDependencies(input: {
    projectId: string;
    owner: ProjectOwner;
    parsed: ParsedDependency[];
    packageLock?: Record<string, unknown>;
  }) {
    const current = await this.deps.dependencies.listCurrent(input.projectId);
    const keptIds: string[] = [];
    let resolved = 0;
    let unresolved = 0;

    for (const dependency of input.parsed) {
      const stored = await this.storeOneDependency({
        projectId: input.projectId,
        owner: input.owner,
        dependency,
        packageLock: input.packageLock,
        current,
      });
      keptIds.push(stored.id);

      if (stored.resolved) {
        resolved += 1;
      } else {
        unresolved += 1;
      }
    }

    await this.deps.dependencies.markMissingAsHistorical(input.projectId, keptIds);
    return { resolved, unresolved };
  }

  private async storeOneDependency(input: {
    projectId: string;
    owner: ProjectOwner;
    dependency: ParsedDependency;
    packageLock?: Record<string, unknown>;
    current: Array<{
      id: string;
      packageName: string;
      scope: ParsedDependency["scope"];
      resolutionStatus: string;
    }>;
  }): Promise<{ id: string; resolved: boolean }> {
    const resolution = await this.deps.versionResolution.resolve(
      input.dependency.packageName,
      input.dependency.declaredRange,
      input.packageLock,
    );
    const storedDependency = {
      projectId: input.projectId,
      packageName: input.dependency.packageName,
      scope: input.dependency.scope,
      declaredRange: input.dependency.declaredRange,
      resolvedVersion: resolution.resolvedVersion,
      source: resolution.source,
      resolutionStatus: resolution.resolutionStatus,
    };
    const existing = input.current.find(
      (candidate) =>
        candidate.packageName === input.dependency.packageName &&
        candidate.scope === input.dependency.scope,
    );
    const saved = existing
      ? await this.deps.dependencies.updateCurrent(existing.id, storedDependency)
      : await this.deps.dependencies.createCurrent(storedDependency);
    const isResolved = resolution.resolutionStatus === ResolutionStatus.RESOLVED;

    if (isResolved) {
      return { id: saved.id, resolved: true };
    }

    const wasAlreadyUnresolved =
      existing?.resolutionStatus === ResolutionStatus.UNRESOLVED;
    if (!wasAlreadyUnresolved) {
      await this.deps.alertService.notifyUnresolved({
        userId: input.owner.id,
        email: input.owner.email,
        title: `Could not resolve ${input.dependency.packageName} ${input.dependency.declaredRange}`,
      });
    }

    return { id: saved.id, resolved: false };
  }

  private async findOrCreateProject(input: {
    ownerId: string;
    name: string;
    contributorPackagePermission: (typeof ContributorPackagePermission)[keyof typeof ContributorPackagePermission];
  }) {
    const existing = await this.deps.projects.findByOwnerAndName(
      input.ownerId,
      input.name,
    );

    if (existing.found) {
      return existing.record;
    }

    const project = await this.deps.projects.createWithOwnerMembership(input);
    await this.deps.auditService.record(
      project.id,
      input.ownerId,
      AuditAction.PROJECT_CREATED,
    );
    return project;
  }
}

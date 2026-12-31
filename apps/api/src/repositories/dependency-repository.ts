import { FindingStatus, ResolutionStatus } from "@sscs/shared";
import type { DatabaseClient } from "../db/prisma.js";
import type { Page, PageSlice } from "../http/pagination.js";
import type { DependencyRecord, ResolvedDependencyRecord } from "./records.js";

export type NewDependency = {
  projectId: string;
  packageName: string;
  installPath: string;
  scope: DependencyRecord["scope"];
  declaredRange: string;
  resolvedVersion: string | null;
  source: DependencyRecord["source"];
  resolutionStatus: DependencyRecord["resolutionStatus"];
};

export interface DependencyRepository {
  createCurrent(dependency: NewDependency): Promise<DependencyRecord>;
  updateCurrent(dependencyId: string, dependency: NewDependency): Promise<DependencyRecord>;
  markMissingAsHistorical(projectId: string, currentIds: string[]): Promise<void>;
  listCurrent(projectId: string): Promise<DependencyRecord[]>;
  listCurrentPage(projectId: string, slice: PageSlice): Promise<Page<DependencyRecord>>;
  listResolvedCurrent(projectId: string): Promise<ResolvedDependencyRecord[]>;
}

export class PrismaDependencyRepository implements DependencyRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async createCurrent(dependency: NewDependency): Promise<DependencyRecord> {
    const created = await this.prisma.dependency.create({
      data: { ...dependency, isCurrent: true },
    });
    return toDependencyRecord(created);
  }

  async updateCurrent(dependencyId: string, dependency: NewDependency): Promise<DependencyRecord> {
    const updated = await this.prisma.dependency.update({
      where: { id: dependencyId },
      data: {
        installPath: dependency.installPath,
        scope: dependency.scope,
        declaredRange: dependency.declaredRange,
        resolvedVersion: dependency.resolvedVersion,
        source: dependency.source,
        resolutionStatus: dependency.resolutionStatus,
        isCurrent: true,
      },
    });
    return toDependencyRecord(updated);
  }

  async markMissingAsHistorical(projectId: string, currentIds: string[]): Promise<void> {
    await this.prisma.dependency.updateMany({
      where: {
        projectId,
        isCurrent: true,
        ...(currentIds.length > 0 ? { id: { notIn: currentIds } } : {}),
      },
      data: { isCurrent: false },
    });
    await this.prisma.finding.updateMany({
      where: {
        dependency: { projectId, isCurrent: false },
        status: { not: FindingStatus.RESOLVED },
      },
      data: { status: FindingStatus.RESOLVED },
    });
  }

  async listCurrent(projectId: string): Promise<DependencyRecord[]> {
    const dependencies = await this.prisma.dependency.findMany({
      where: { projectId, isCurrent: true },
      orderBy: [{ scope: "desc" }, { packageName: "asc" }, { installPath: "asc" }],
    });
    return dependencies.map(toDependencyRecord);
  }

  async listCurrentPage(projectId: string, slice: PageSlice): Promise<Page<DependencyRecord>> {
    const where = { projectId, isCurrent: true };
    const [dependencies, total] = await Promise.all([
      this.prisma.dependency.findMany({
        where,
        orderBy: [{ scope: "desc" }, { packageName: "asc" }, { installPath: "asc" }],
        skip: slice.skip,
        take: slice.take,
      }),
      this.prisma.dependency.count({ where }),
    ]);
    return { items: dependencies.map(toDependencyRecord), total };
  }

  async listResolvedCurrent(projectId: string): Promise<ResolvedDependencyRecord[]> {
    const dependencies = await this.prisma.dependency.findMany({
      where: {
        projectId,
        isCurrent: true,
        resolutionStatus: ResolutionStatus.RESOLVED,
        resolvedVersion: { not: null },
      },
    });

    return dependencies.filter(hasResolvedVersion).map((dependency) => ({
      ...toDependencyRecord(dependency),
      resolvedVersion: dependency.resolvedVersion,
    }));
  }
}

function hasResolvedVersion<T extends { resolvedVersion: string | null }>(
  dependency: T,
): dependency is T & { resolvedVersion: string } {
  return dependency.resolvedVersion !== null;
}

function toDependencyRecord(dependency: {
  id: string;
  projectId: string;
  packageName: string;
  installPath: string;
  scope: DependencyRecord["scope"];
  declaredRange: string;
  resolvedVersion: string | null;
  source: DependencyRecord["source"];
  resolutionStatus: DependencyRecord["resolutionStatus"];
}): DependencyRecord {
  return {
    id: dependency.id,
    projectId: dependency.projectId,
    packageName: dependency.packageName,
    installPath: dependency.installPath,
    scope: dependency.scope,
    declaredRange: dependency.declaredRange,
    resolvedVersion: dependency.resolvedVersion,
    source: dependency.source,
    resolutionStatus: dependency.resolutionStatus,
  };
}

import type { PrismaClient } from "@prisma/client";
import { ResolutionStatus } from "@sscs/shared";
import type {
  DependencyRecord,
  ResolvedDependencyRecord,
} from "./records.js";

export type NewDependency = {
  projectId: string;
  packageName: string;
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
  listResolvedCurrent(projectId: string): Promise<ResolvedDependencyRecord[]>;
}

export class PrismaDependencyRepository implements DependencyRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createCurrent(dependency: NewDependency): Promise<DependencyRecord> {
    const created = await this.prisma.dependency.create({
      data: {
        ...dependency,
        isCurrent: true,
      },
    });

    return toDependencyRecord(created);
  }

  async updateCurrent(
    dependencyId: string,
    dependency: NewDependency,
  ): Promise<DependencyRecord> {
    const updated = await this.prisma.dependency.update({
      where: { id: dependencyId },
      data: {
        declaredRange: dependency.declaredRange,
        resolvedVersion: dependency.resolvedVersion,
        source: dependency.source,
        resolutionStatus: dependency.resolutionStatus,
        isCurrent: true,
      },
    });

    return toDependencyRecord(updated);
  }

  async markMissingAsHistorical(
    projectId: string,
    currentIds: string[],
  ): Promise<void> {
    await this.prisma.dependency.updateMany({
      where: {
        projectId,
        isCurrent: true,
        id: { notIn: currentIds },
      },
      data: { isCurrent: false },
    });
  }

  async listCurrent(projectId: string): Promise<DependencyRecord[]> {
    const dependencies = await this.prisma.dependency.findMany({
      where: { projectId, isCurrent: true },
      orderBy: [{ scope: "asc" }, { packageName: "asc" }],
    });

    return dependencies.map(toDependencyRecord);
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
    scope: dependency.scope,
    declaredRange: dependency.declaredRange,
    resolvedVersion: dependency.resolvedVersion,
    source: dependency.source,
    resolutionStatus: dependency.resolutionStatus,
  };
}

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
  markCurrentAsHistorical(projectId: string): Promise<void>;
  createCurrent(dependency: NewDependency): Promise<void>;
  listCurrent(projectId: string): Promise<DependencyRecord[]>;
  listResolvedCurrent(projectId: string): Promise<ResolvedDependencyRecord[]>;
}

export class PrismaDependencyRepository implements DependencyRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async markCurrentAsHistorical(projectId: string): Promise<void> {
    await this.prisma.dependency.updateMany({
      where: { projectId, isCurrent: true },
      data: { isCurrent: false },
    });
  }

  async createCurrent(dependency: NewDependency): Promise<void> {
    await this.prisma.dependency.create({
      data: {
        ...dependency,
        isCurrent: true,
      },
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

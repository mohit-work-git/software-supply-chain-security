import type { PrismaClient } from "@prisma/client";
import { AuditAction, ScanStatus } from "@sscs/shared";
import type { IVulnerabilitySource } from "../../adapters/osv/vulnerability-source.js";
import { ERROR_MESSAGES, LOG_MESSAGES } from "../../constants/index.js";
import { withTransaction } from "../../db/transaction.js";
import { NotFoundError } from "../../errors/app-error.js";
import { logger } from "../../logger/logger.js";
import type { DependencyRepository } from "../../repositories/dependency-repository.js";
import type { ProjectRepository } from "../../repositories/project-repository.js";
import type { ResolvedDependencyRecord } from "../../repositories/records.js";
import type { ScanRunRepository } from "../../repositories/scan-run-repository.js";
import type { AuditService } from "../audit/audit-service.js";
import type { ProjectAccessService } from "../projects/project-access.js";
import { ScanFindingSynchronizer } from "./scan-finding-synchronizer.js";

export type ScanResult = {
  scanId: string;
  status: typeof ScanStatus.SUCCESS | typeof ScanStatus.FAILED;
  queried: number;
  newFindings: number;
};

export type VulnerabilityScanDependencies = {
  prisma: PrismaClient;
  projects: ProjectRepository;
  dependencies: DependencyRepository;
  scanRuns: ScanRunRepository;
  vulnerabilitySource: IVulnerabilitySource;
  projectAccess: ProjectAccessService;
  auditService: AuditService;
};

export class VulnerabilityScanService {
  constructor(private readonly deps: VulnerabilityScanDependencies) {}

  async scanProjectForUser(projectId: string, userId: string): Promise<ScanResult> {
    await this.deps.projectAccess.requireWritableOwner(projectId, userId);
    return this.scanProject(projectId, userId);
  }

  async listForUser(projectId: string, userId: string) {
    await this.deps.projectAccess.requireMember(projectId, userId);
    const scans = await this.deps.scanRuns.listForProject(projectId);
    return scans.map((scan) => ({
      id: scan.id,
      status: scan.status,
      startedAt: scan.startedAt.toISOString(),
      finishedAt: scan.finishedAt?.toISOString() ?? null,
      error: scan.error,
      queried: scan.queried,
      newFindings: scan.newFindings,
    }));
  }

  async scanProject(projectId: string, actorId: string): Promise<ScanResult> {
    const projectLookup = await this.deps.projects.findByIdWithOwner(projectId);
    if (!projectLookup.found) {
      throw new NotFoundError(ERROR_MESSAGES.PROJECT_NOT_FOUND);
    }

    const startedAt = new Date();
    const dependencies = await this.deps.dependencies.listResolvedCurrent(projectId);

    try {
      const persisted = await this.persistSuccessfulScan(projectId, actorId, dependencies, startedAt);
      return persisted.result;
    } catch (error) {
      return this.recordFailedScan({ projectId, actorId, startedAt, error });
    }
  }

  private async persistSuccessfulScan(
    projectId: string,
    actorId: string,
    dependencies: ResolvedDependencyRecord[],
    startedAt: Date,
  ) {
    const queryResults = await this.deps.vulnerabilitySource.queryBatch(
      dependencies.map((dependency) => ({
        packageName: dependency.packageName,
        version: dependency.resolvedVersion,
      })),
    );

    return withTransaction(this.deps.prisma, async (repositories) => {
      const synchronizer = new ScanFindingSynchronizer(
        repositories.advisories,
        repositories.findings,
      );
      let newFindings = 0;

      for (const [index, dependency] of dependencies.entries()) {
        const synced = await synchronizer.synchronizeDependency(
          dependency.id,
          queryResults[index] ?? [],
        );
        newFindings += synced.newFindings;
      }

      const scan = await repositories.scanRuns.recordSuccess({
        projectId,
        startedAt,
        queried: dependencies.length,
        newFindings,
      });
      await repositories.auditLogs.record(projectId, actorId, AuditAction.SCAN_COMPLETED);

      return {
        result: {
          scanId: scan.id,
          status: ScanStatus.SUCCESS,
          queried: dependencies.length,
          newFindings,
        } satisfies ScanResult,
      };
    });
  }

  private async recordFailedScan(input: {
    projectId: string;
    actorId: string;
    startedAt: Date;
    error: unknown;
  }): Promise<ScanResult> {
    const message =
      input.error instanceof Error ? input.error.message : ERROR_MESSAGES.OSV_SCAN_FAILED;
    logger.error({ err: input.error, projectId: input.projectId }, LOG_MESSAGES.SCAN_FAILED);

    const scan = await this.deps.scanRuns.recordFailure({
      projectId: input.projectId,
      startedAt: input.startedAt,
      error: message,
    });
    await this.deps.auditService.record(input.projectId, input.actorId, AuditAction.SCAN_FAILED);

    return {
      scanId: scan.id,
      status: ScanStatus.FAILED,
      queried: 0,
      newFindings: 0,
    };
  }
}

import type { PrismaClient } from "../../db/prisma-client.js";
import { AuditAction, ScanStatus } from "@sscs/shared";
import type { IVulnerabilitySource } from "../../adapters/osv/vulnerability-source.js";
import { ERROR_MESSAGES, LOG_MESSAGES } from "../../constants/index.js";
import { withTransaction } from "../../db/transaction.js";
import { NotFoundError } from "../../errors/app-error.js";
import {
  toPageSlice,
  toPaginated,
  type PaginationQuery,
} from "../../http/pagination.js";
import { logger } from "../../logger/logger.js";
import type { DependencyRepository } from "../../repositories/dependency-repository.js";
import type { ProjectRepository } from "../../repositories/project-repository.js";
import type { ResolvedDependencyRecord } from "../../repositories/records.js";
import type { ScanRunRepository } from "../../repositories/scan-run-repository.js";
import type { AlertService } from "../alerts/alert-service.js";
import { ALERT_TITLES } from "../dependencies/dependency-constants.js";
import type { AuditService } from "../audit/audit-service.js";
import type { ProjectAccessService } from "../projects/project-access.js";
import {
  ScanFindingSynchronizer,
  type PendingScanAlert,
} from "./scan-finding-synchronizer.js";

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
  alertService: AlertService;
  auditService: AuditService;
};

export class VulnerabilityScanService {
  constructor(private readonly deps: VulnerabilityScanDependencies) {}

  async scanProjectForUser(
    projectId: string,
    userId: string,
  ): Promise<ScanResult> {
    await this.deps.projectAccess.requireWritableOwner(projectId, userId);
    return this.scanProject(projectId, userId);
  }

  async listForUser(projectId: string, userId: string, query: PaginationQuery) {
    await this.deps.projectAccess.requireMember(projectId, userId);
    const page = await this.deps.scanRuns.listForProject(
      projectId,
      toPageSlice(query),
    );
    return toPaginated(
      {
        items: page.items.map((scan) => ({
          id: scan.id,
          status: scan.status,
          startedAt: scan.startedAt.toISOString(),
          finishedAt: scan.finishedAt?.toISOString() ?? null,
          error:
            scan.status === ScanStatus.FAILED
              ? ERROR_MESSAGES.OSV_SCAN_FAILED
              : scan.error,
          queried: scan.queried,
          newFindings: scan.newFindings,
        })),
        total: page.total,
      },
      query,
    );
  }

  async scanProject(projectId: string, actorId: string): Promise<ScanResult> {
    const projectLookup = await this.deps.projects.findByIdWithOwner(projectId);
    if (!projectLookup.found) {
      throw new NotFoundError(ERROR_MESSAGES.PROJECT_NOT_FOUND);
    }

    const startedAt = new Date();
    const dependencies =
      await this.deps.dependencies.listResolvedCurrent(projectId);
    const owner = projectLookup.record.owner;

    try {
      const persisted = await this.persistSuccessfulScan(
        projectId,
        actorId,
        dependencies,
        startedAt,
      );
      await this.notifyNewFindings(
        owner,
        projectLookup.record.name,
        dependencies,
        persisted.alerts,
      );
      return persisted.result;
    } catch (error) {
      return this.recordFailedScan({
        projectId,
        actorId,
        owner,
        startedAt,
        error,
      });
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
      const synced = await synchronizer.synchronize(
        dependencies.map((dependency, index) => ({
          dependencyId: dependency.id,
          advisories: queryResults[index] ?? [],
        })),
      );
      const alerts = synced.alerts;
      const newFindings = synced.newFindings;

      const scan = await repositories.scanRuns.recordSuccess({
        projectId,
        startedAt,
        queried: dependencies.length,
        newFindings,
      });
      await repositories.auditLogs.record(
        projectId,
        actorId,
        AuditAction.SCAN_COMPLETED,
      );

      return {
        alerts,
        result: {
          scanId: scan.id,
          status: ScanStatus.SUCCESS,
          queried: dependencies.length,
          newFindings,
        } satisfies ScanResult,
      };
    });
  }

  private async notifyNewFindings(
    owner: { id: string; email: string },
    projectName: string,
    dependencies: ResolvedDependencyRecord[],
    alerts: PendingScanAlert[],
  ) {
    if (alerts.length === 0) {
      return;
    }

    const dependenciesById = new Map(
      dependencies.map((dependency) => [dependency.id, dependency]),
    );
    try {
      await this.deps.alertService.notifyScanAdvisories({
        userId: owner.id,
        email: owner.email,
        projectName,
        findings: alerts.map((alert) =>
          toDigestFinding(alert, dependenciesById),
        ),
      });
    } catch (error) {
      logger.error(
        { err: error, projectName },
        LOG_MESSAGES.SCAN_NOTIFY_FAILED,
      );
    }
  }

  private async recordFailedScan(input: {
    projectId: string;
    actorId: string;
    owner: { id: string; email: string };
    startedAt: Date;
    error: unknown;
  }): Promise<ScanResult> {
    const message =
      input.error instanceof Error
        ? input.error.message
        : ERROR_MESSAGES.OSV_SCAN_FAILED;
    logger.error(
      { err: input.error, projectId: input.projectId },
      LOG_MESSAGES.SCAN_FAILED,
    );

    const scan = await this.deps.scanRuns.recordFailure({
      projectId: input.projectId,
      startedAt: input.startedAt,
      error: message,
    });
    await this.deps.auditService.record(
      input.projectId,
      input.actorId,
      AuditAction.SCAN_FAILED,
    );
    await this.deps.alertService.notifyScanFailed({
      userId: input.owner.id,
      email: input.owner.email,
      title: ALERT_TITLES.scanFailed,
    });

    return {
      scanId: scan.id,
      status: ScanStatus.FAILED,
      queried: 0,
      newFindings: 0,
    };
  }
}

function toDigestFinding(
  alert: PendingScanAlert,
  dependenciesById: Map<string, ResolvedDependencyRecord>,
) {
  const dependency = dependenciesById.get(alert.dependencyId);
  if (!dependency) {
    throw new Error(`Scan alert ${alert.findingId} is missing its dependency`);
  }

  return {
    findingId: alert.findingId,
    title: alert.title,
    osvId: alert.osvId,
    packageName: dependency.packageName,
    installedVersion: dependency.resolvedVersion,
    summary: alert.summary,
    severity: alert.severity,
    fixedVersion: alert.fixedVersion,
    isReturned: alert.isReturned,
  };
}

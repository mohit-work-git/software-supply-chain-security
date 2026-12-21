import { AuditAction, ScanStatus } from "@sscs/shared";
import type { IVulnerabilitySource } from "../../adapters/osv/vulnerability-source.js";
import { NotFoundError } from "../../errors/app-error.js";
import { logger } from "../../logger/logger.js";
import type { DependencyRepository } from "../../repositories/dependency-repository.js";
import type { ProjectRepository } from "../../repositories/project-repository.js";
import type { ResolvedDependencyRecord } from "../../repositories/records.js";
import type { ScanRunRepository } from "../../repositories/scan-run-repository.js";
import type { AlertService } from "../alerts/alert-service.js";
import type { AuditService } from "../audit/audit-service.js";
import type { ProjectAccessService } from "../projects/project-access.js";
import type { ScanFindingSynchronizer } from "./scan-finding-synchronizer.js";

export type ScanResult = {
  scanId: string;
  status: typeof ScanStatus.SUCCESS | typeof ScanStatus.FAILED;
  queried: number;
  newFindings: number;
};

export type VulnerabilityScanDependencies = {
  projects: ProjectRepository;
  dependencies: DependencyRepository;
  scanRuns: ScanRunRepository;
  vulnerabilitySource: IVulnerabilitySource;
  findingSynchronizer: ScanFindingSynchronizer;
  projectAccess: ProjectAccessService;
  alertService: AlertService;
  auditService: AuditService;
};

export class VulnerabilityScanService {
  constructor(private readonly deps: VulnerabilityScanDependencies) {}

  async scanProjectForUser(projectId: string, userId: string): Promise<ScanResult> {
    await this.deps.projectAccess.requireOwner(projectId, userId);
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
      throw new NotFoundError("Project not found");
    }

    const startedAt = new Date();
    const dependencies = await this.deps.dependencies.listResolvedCurrent(projectId);
    const owner = projectLookup.record.owner;

    try {
      const newFindings = await this.persistSuccessfulScan(dependencies, owner);
      const scan = await this.deps.scanRuns.recordSuccess({
        projectId,
        startedAt,
        queried: dependencies.length,
        newFindings,
      });

      await this.deps.auditService.record(projectId, actorId, AuditAction.SCAN_COMPLETED);

      return {
        scanId: scan.id,
        status: ScanStatus.SUCCESS,
        queried: dependencies.length,
        newFindings,
      };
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
    dependencies: ResolvedDependencyRecord[],
    owner: { id: string; email: string },
  ): Promise<number> {
    const queryResults = await this.deps.vulnerabilitySource.queryBatch(
      dependencies.map((dependency) => ({
        packageName: dependency.packageName,
        version: dependency.resolvedVersion,
      })),
    );

    let newFindings = 0;
    for (const [index, dependency] of dependencies.entries()) {
      newFindings += await this.deps.findingSynchronizer.synchronizeDependency(
        dependency.id,
        queryResults[index] ?? [],
        owner,
      );
    }

    return newFindings;
  }

  private async recordFailedScan(input: {
    projectId: string;
    actorId: string;
    owner: { id: string; email: string };
    startedAt: Date;
    error: unknown;
  }): Promise<ScanResult> {
    const message = input.error instanceof Error ? input.error.message : "OSV scan failed";
    logger.error({ err: input.error, projectId: input.projectId }, "Vulnerability scan failed");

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
      title: "Vulnerability scan failed",
    });

    return {
      scanId: scan.id,
      status: ScanStatus.FAILED,
      queried: 0,
      newFindings: 0,
    };
  }
}

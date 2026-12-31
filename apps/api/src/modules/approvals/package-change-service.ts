import type { PrismaClient } from "../../db/prisma-client.js";
import {
  ApprovalStatus,
  AuditAction,
  ContributorPackagePermission,
  MemberRole,
} from "@sscs/shared";
import { ERROR_MESSAGES } from "../../constants/index.js";
import { withTransaction } from "../../db/transaction.js";
import { ConflictError, ForbiddenError, NotFoundError } from "../../errors/app-error.js";
import {
  toPageSlice,
  toPaginated,
  type PaginationQuery,
} from "../../http/pagination.js";
import type { PackageChangeRepository } from "../../repositories/package-change-repository.js";
import type { PackageChangeRecord } from "../../repositories/records.js";
import type { AlertService } from "../alerts/alert-service.js";
import type { AuditService } from "../audit/audit-service.js";
import {
  ALERT_TITLES,
  PACKAGE_CHANGE_STATUS,
} from "../dependencies/dependency-constants.js";
import type { DependencyIngestionService } from "../dependencies/ingestion-service.js";
import { readValidatedManifest } from "../dependencies/lockfile-graph.js";
import { withProjectWriteLock } from "../dependencies/project-write-lock.js";
import type { ProjectAccessService } from "../projects/project-access.js";
import type { VulnerabilityScanService } from "../scans/scan-service.js";

type ManifestChange = {
  packageJson: Record<string, unknown>;
  packageLock?: Record<string, unknown>;
};

export type PackageChangeDependencies = {
  prisma: PrismaClient;
  packageChanges: PackageChangeRepository;
  projectAccess: ProjectAccessService;
  ingestionService: DependencyIngestionService;
  scanService: VulnerabilityScanService;
  alertService: AlertService;
  auditService: AuditService;
};

export class PackageChangeService {
  constructor(private readonly deps: PackageChangeDependencies) {}

  async submit(projectId: string, userId: string, change: ManifestChange) {
    const access = await this.deps.projectAccess.requireWritableMember(projectId, userId);

    if (this.canApplyImmediately(access.role, access.contributorPackagePermission)) {
      const result = await this.deps.ingestionService.applyManifest({
        projectId,
        actorId: userId,
        packageJson: change.packageJson,
        packageLock: change.packageLock,
      });
      return { status: PACKAGE_CHANGE_STATUS.APPLIED, projectId, ...result };
    }

    if (
      access.role === MemberRole.CONTRIBUTOR &&
      access.contributorPackagePermission === ContributorPackagePermission.APPROVAL_REQUIRED
    ) {
      return this.createPendingRequest({
        projectId,
        userId,
        ownerId: access.ownerId,
        change,
      });
    }

    throw new ForbiddenError(ERROR_MESSAGES.CONTRIBUTOR_CANNOT_MODIFY);
  }

  async listForUser(userId: string, query: PaginationQuery) {
    const page = await this.deps.packageChanges.listForUser(userId, toPageSlice(query));
    return toPaginated(
      { items: page.items.map((request) => this.toApprovalDto(request)), total: page.total },
      query,
    );
  }

  async approve(approvalId: string, ownerId: string) {
    const request = await this.requirePendingOwnedRequest(approvalId, ownerId);
    await this.deps.projectAccess.requireWritableOwner(request.projectId, ownerId);

    return withProjectWriteLock(request.projectId, async () => {
      const prepared = await this.deps.ingestionService.prepareManifest({
        projectId: request.projectId,
        actorId: ownerId,
        packageJson: request.packageJson,
        packageLock: request.packageLock ?? undefined,
      });
      const persisted = await withTransaction(this.deps.prisma, async (repositories) => {
        const decided = await repositories.packageChanges.decide({
          approvalId: request.id,
          ownerId,
          status: ApprovalStatus.APPROVED,
          decidedAt: new Date(),
        });
        if (!decided.found) {
          throw new ConflictError(ERROR_MESSAGES.APPROVAL_ALREADY_DECIDED);
        }

        const stored = await this.deps.ingestionService.storePreparedManifest(prepared, repositories);
        await repositories.auditLogs.record(
          request.projectId,
          ownerId,
          AuditAction.PACKAGE_CHANGE_APPROVED,
        );
        return stored;
      });

      await this.deps.ingestionService.notifyUnresolved(persisted.alerts);
      const scan = await this.deps.scanService.scanProject(request.projectId, ownerId);
      const updatedLookup = await this.deps.packageChanges.findById(request.id);
      if (!updatedLookup.found) {
        throw new NotFoundError(ERROR_MESSAGES.APPROVAL_NOT_FOUND);
      }

      await this.deps.alertService.notifyUser({
        userId: request.requesterId,
        email: request.requester.email,
        title: ALERT_TITLES.packageChangeApproved(request.project.name),
        emailKind: "approvalApproved",
      });

      return {
        approval: this.toApprovalDto(updatedLookup.record),
        applied: {
          imported: persisted.imported,
          resolved: persisted.resolved,
          unresolved: persisted.unresolved,
          scanId: scan.scanId,
        },
      };
    });
  }

  async reject(approvalId: string, ownerId: string) {
    const request = await this.requirePendingOwnedRequest(approvalId, ownerId);
    await this.deps.projectAccess.requireWritableOwner(request.projectId, ownerId);

    const updated = await withTransaction(this.deps.prisma, async (repositories) => {
      const decided = await repositories.packageChanges.decide({
        approvalId: request.id,
        ownerId,
        status: ApprovalStatus.REJECTED,
        decidedAt: new Date(),
      });
      if (!decided.found) {
        throw new ConflictError(ERROR_MESSAGES.APPROVAL_ALREADY_DECIDED);
      }
      await repositories.auditLogs.record(
        request.projectId,
        ownerId,
        AuditAction.PACKAGE_CHANGE_REJECTED,
      );
      return decided.record;
    });

    await this.deps.alertService.notifyUser({
      userId: request.requesterId,
      email: request.requester.email,
      title: ALERT_TITLES.packageChangeRejected(request.project.name),
      emailKind: "approvalRejected",
    });

    return this.toApprovalDto(updated);
  }

  private canApplyImmediately(role: string, permission: string): boolean {
    return role === MemberRole.OWNER || permission === ContributorPackagePermission.CAN_MODIFY;
  }

  private async createPendingRequest(input: {
    projectId: string;
    userId: string;
    ownerId: string;
    change: ManifestChange;
  }) {
    readValidatedManifest(input.change.packageJson, input.change.packageLock);
    const created = await this.deps.packageChanges.create({
      projectId: input.projectId,
      requesterId: input.userId,
      packageJson: input.change.packageJson,
      packageLock: input.change.packageLock,
    });

    await this.deps.auditService.record(
      input.projectId,
      input.userId,
      AuditAction.PACKAGE_CHANGE_REQUESTED,
    );
    await this.deps.alertService.notifyUser({
      userId: input.ownerId,
      email: created.project.owner.email,
      title: ALERT_TITLES.packageChangeRequested(created.requester.email),
      emailKind: "approvalRequest",
    });

    return {
      status: PACKAGE_CHANGE_STATUS.PENDING,
      approval: this.toApprovalDto(created),
    };
  }

  private async requirePendingOwnedRequest(approvalId: string, ownerId: string) {
    const requestLookup = await this.deps.packageChanges.findById(approvalId);
    if (!requestLookup.found) {
      throw new NotFoundError(ERROR_MESSAGES.APPROVAL_NOT_FOUND);
    }

    const request = requestLookup.record;
    if (request.project.ownerId !== ownerId) {
      await this.deps.projectAccess.requireMember(request.projectId, ownerId);
      throw new ForbiddenError(ERROR_MESSAGES.APPROVAL_OWNER_ONLY);
    }
    if (request.status !== ApprovalStatus.PENDING) {
      throw new ConflictError(ERROR_MESSAGES.APPROVAL_ALREADY_DECIDED);
    }
    return request;
  }

  private toApprovalDto(request: PackageChangeRecord) {
    return {
      id: request.id,
      projectId: request.projectId,
      projectName: request.project.name,
      requesterId: request.requesterId,
      requesterEmail: request.requester.email,
      status: request.status,
      createdAt: request.createdAt.toISOString(),
      decidedAt: request.decidedAt?.toISOString() ?? null,
    };
  }
}

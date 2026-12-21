import {
  ApprovalStatus,
  AuditAction,
  ContributorPackagePermission,
  MemberRole,
} from "@sscs/shared";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../errors/app-error.js";
import type { PackageChangeRepository } from "../../repositories/package-change-repository.js";
import type { PackageChangeRecord } from "../../repositories/records.js";
import type { AlertService } from "../alerts/alert-service.js";
import type { AuditService } from "../audit/audit-service.js";
import type { DependencyIngestionService } from "../dependencies/ingestion-service.js";
import type { ProjectAccessService } from "../projects/project-access.js";

type ManifestChange = {
  packageJson: Record<string, unknown>;
  packageLock?: Record<string, unknown>;
};

export type PackageChangeDependencies = {
  packageChanges: PackageChangeRepository;
  projectAccess: ProjectAccessService;
  ingestionService: DependencyIngestionService;
  alertService: AlertService;
  auditService: AuditService;
};

export class PackageChangeService {
  constructor(private readonly deps: PackageChangeDependencies) {}

  async submit(projectId: string, userId: string, change: ManifestChange) {
    const access = await this.deps.projectAccess.requireMember(projectId, userId);

    if (this.canApplyImmediately(access.role, access.contributorPackagePermission)) {
      const result = await this.deps.ingestionService.applyManifest({
        projectId,
        actorId: userId,
        packageJson: change.packageJson,
        packageLock: change.packageLock,
      });
      return { status: "APPLIED" as const, projectId, ...result };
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

    throw new ForbiddenError("Contributors cannot modify packages on this project");
  }

  async listForUser(userId: string) {
    const requests = await this.deps.packageChanges.listForUser(userId);
    return requests.map((request) => this.toApprovalDto(request));
  }

  async approve(approvalId: string, ownerId: string) {
    const request = await this.requirePendingOwnedRequest(approvalId, ownerId);
    const applied = await this.deps.ingestionService.applyManifest({
      projectId: request.projectId,
      actorId: ownerId,
      packageJson: request.packageJson,
      packageLock: request.packageLock ?? undefined,
    });

    const updated = await this.deps.packageChanges.decide({
      approvalId: request.id,
      ownerId,
      status: ApprovalStatus.APPROVED,
      decidedAt: new Date(),
    });
    await this.deps.auditService.record(
      request.projectId,
      ownerId,
      AuditAction.PACKAGE_CHANGE_APPROVED,
    );
    await this.deps.alertService.notifyUser({
      userId: request.requesterId,
      email: request.requester.email,
      title: `Package change approved for ${request.project.name}`,
    });

    return { approval: this.toApprovalDto(updated), applied };
  }

  async reject(approvalId: string, ownerId: string) {
    const request = await this.requirePendingOwnedRequest(approvalId, ownerId);
    const updated = await this.deps.packageChanges.decide({
      approvalId: request.id,
      ownerId,
      status: ApprovalStatus.REJECTED,
      decidedAt: new Date(),
    });

    await this.deps.auditService.record(
      request.projectId,
      ownerId,
      AuditAction.PACKAGE_CHANGE_REJECTED,
    );
    await this.deps.alertService.notifyUser({
      userId: request.requesterId,
      email: request.requester.email,
      title: `Package change rejected for ${request.project.name}`,
    });

    return this.toApprovalDto(updated);
  }

  private canApplyImmediately(role: string, permission: string): boolean {
    return (
      role === MemberRole.OWNER ||
      permission === ContributorPackagePermission.CAN_MODIFY
    );
  }

  private async createPendingRequest(input: {
    projectId: string;
    userId: string;
    ownerId: string;
    change: ManifestChange;
  }) {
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
      title: `${created.requester.email} requested a package.json change`,
    });

    return {
      status: "PENDING" as const,
      approval: this.toApprovalDto(created),
    };
  }

  private async requirePendingOwnedRequest(approvalId: string, ownerId: string) {
    const requestLookup = await this.deps.packageChanges.findById(approvalId);

    if (!requestLookup.found) {
      throw new NotFoundError("Approval not found");
    }

    const request = requestLookup.record;
    if (request.project.ownerId !== ownerId) {
      throw new ForbiddenError("Only the project owner can decide this approval");
    }

    if (request.status !== ApprovalStatus.PENDING) {
      throw new ConflictError("This approval has already been decided");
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

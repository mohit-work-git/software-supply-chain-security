import {
  AuditAction,
  DependencyScope,
  FindingStatus,
} from "@sscs/shared";
import { ForbiddenError, NotFoundError } from "../../errors/app-error.js";
import type { FindingRepository } from "../../repositories/finding-repository.js";
import type { FindingDetails, FindingWithProject } from "../../repositories/records.js";
import type { AuditService } from "../audit/audit-service.js";
import type { ProjectAccessService } from "../projects/project-access.js";

type FindingFilters = {
  status?: string;
  scope?: string;
  packageName?: string;
};

export class FindingService {
  constructor(
    private readonly findings: FindingRepository,
    private readonly projectAccess: ProjectAccessService,
    private readonly auditService: AuditService,
  ) {}

  async list(projectId: string, userId: string, filters: FindingFilters) {
    await this.projectAccess.requireMember(projectId, userId);

    const findings = await this.findings.listCurrentForProject(projectId, {
      status: filters.status as FindingDetails["status"] | undefined,
      scope: filters.scope as FindingDetails["dependency"]["scope"] | undefined,
      packageName: filters.packageName,
    });

    return findings
      .map((finding) => this.toFindingDto(finding))
      .sort(compareFindings);
  }

  async updateStatus(
    findingId: string,
    userId: string,
    status: "IGNORED" | "FIXED",
  ) {
    const finding = await this.requireFinding(findingId);
    const access = await this.projectAccess.requireMember(
      finding.dependency.projectId,
      userId,
    );

    if (access.role !== "OWNER") {
      throw new ForbiddenError("Only the project owner can update a finding");
    }

    const updated = await this.findings.updateStatus(findingId, status);

    await this.auditService.record(
      finding.dependency.projectId,
      userId,
      status === FindingStatus.IGNORED
        ? AuditAction.FINDING_IGNORED
        : AuditAction.FINDING_FIXED,
    );

    return this.toFindingDto(updated);
  }

  async getForMember(findingId: string, userId: string): Promise<FindingWithProject> {
    const findingLookup = await this.findings.findByIdWithProject(findingId);

    if (!findingLookup.found) {
      throw new NotFoundError("Finding not found");
    }

    await this.projectAccess.requireMember(
      findingLookup.record.dependency.projectId,
      userId,
    );
    return findingLookup.record;
  }

  private async requireFinding(findingId: string): Promise<FindingDetails> {
    const findingLookup = await this.findings.findById(findingId);

    if (!findingLookup.found) {
      throw new NotFoundError("Finding not found");
    }

    return findingLookup.record;
  }

  private toFindingDto(finding: FindingDetails) {
    return {
      id: finding.id,
      dependencyId: finding.dependency.id,
      packageName: finding.dependency.packageName,
      scope: finding.dependency.scope,
      installedVersion: finding.dependency.resolvedVersion ?? "",
      osvId: finding.advisory.osvId,
      summary: finding.advisory.summary,
      aliases: finding.advisory.aliases,
      severity: finding.advisory.severity,
      fixedVersion: finding.advisory.fixedVersion,
      status: finding.status,
      firstSeen: finding.firstSeen.toISOString(),
      lastSeen: finding.lastSeen.toISOString(),
    };
  }
}

function compareFindings(
  left: { scope: string; packageName: string },
  right: { scope: string; packageName: string },
): number {
  if (left.scope !== right.scope) {
    return left.scope === DependencyScope.PROD ? -1 : 1;
  }

  return left.packageName.localeCompare(right.packageName);
}

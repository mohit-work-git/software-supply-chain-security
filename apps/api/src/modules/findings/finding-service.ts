import { AuditAction, FindingStatus, MemberRole, type UpdateFindingRequestDto } from "@sscs/shared";
import { ERROR_MESSAGES } from "../../constants/index.js";
import { ConflictError, ForbiddenError, NotFoundError } from "../../errors/app-error.js";
import {
  toPageSlice,
  toPaginated,
  type PaginationQuery,
} from "../../http/pagination.js";
import type { FindingRepository } from "../../repositories/finding-repository.js";
import type { FindingDetails, FindingListFilters } from "../../repositories/records.js";
import type { AuditService } from "../audit/audit-service.js";
import type { ProjectAccessService } from "../projects/project-access.js";

const FINDING_AUDIT_ACTIONS = {
  OPEN: AuditAction.FINDING_REOPENED,
  IGNORED: AuditAction.FINDING_IGNORED,
  FIXED: AuditAction.FINDING_FIXED,
} as const;

export class FindingService {
  constructor(
    private readonly findings: FindingRepository,
    private readonly projectAccess: ProjectAccessService,
    private readonly auditService: AuditService,
  ) {}

  async list(input: {
    projectId: string;
    userId: string;
    filters: FindingListFilters;
    query: PaginationQuery;
  }) {
    await this.projectAccess.requireMember(input.projectId, input.userId);
    const page = await this.findings.listCurrentForProject(
      input.projectId,
      input.filters,
      toPageSlice(input.query),
    );
    return toPaginated(
      { items: page.items.map((finding) => this.toFindingDto(finding)), total: page.total },
      input.query,
    );
  }

  async updateStatus(findingId: string, userId: string, status: UpdateFindingRequestDto["status"]) {
    const finding = await this.requireFinding(findingId);
    const access = await this.projectAccess.requireWritableMember(
      finding.dependency.projectId,
      userId,
    );

    if (access.role !== MemberRole.OWNER) {
      throw new ForbiddenError(ERROR_MESSAGES.FINDING_OWNER_ONLY);
    }
    if (finding.status === FindingStatus.RESOLVED) {
      throw new ConflictError(ERROR_MESSAGES.FINDING_STATUS_LOCKED);
    }

    const updated = await this.findings.updateStatus(findingId, status);
    await this.auditService.record(
      finding.dependency.projectId,
      userId,
      FINDING_AUDIT_ACTIONS[status],
    );
    return this.toFindingDto(updated);
  }

  private async requireFinding(findingId: string): Promise<FindingDetails> {
    const findingLookup = await this.findings.findById(findingId);
    if (!findingLookup.found) {
      throw new NotFoundError(ERROR_MESSAGES.FINDING_NOT_FOUND);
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

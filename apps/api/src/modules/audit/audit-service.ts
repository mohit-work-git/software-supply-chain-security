import type { AuditAction } from "@sscs/shared";
import {
  toPageSlice,
  toPaginated,
  type PaginationQuery,
} from "../../http/pagination.js";
import type { AuditRepository } from "../../repositories/audit-repository.js";

export class AuditService {
  constructor(private readonly auditLogs: AuditRepository) {}

  record(projectId: string, actorId: string, action: AuditAction): Promise<void> {
    return this.auditLogs.record(projectId, actorId, action);
  }

  async listForProject(projectId: string, query: PaginationQuery) {
    const page = await this.auditLogs.listForProject(projectId, toPageSlice(query));
    return toPaginated(
      {
        items: page.items.map((log) => ({
          id: log.id,
          actorId: log.actorId,
          action: log.action,
          createdAt: log.createdAt.toISOString(),
        })),
        total: page.total,
      },
      query,
    );
  }
}

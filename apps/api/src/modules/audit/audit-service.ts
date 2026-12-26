import type { AuditAction } from "@sscs/shared";
import type { AuditRepository } from "../../repositories/audit-repository.js";

export class AuditService {
  constructor(private readonly auditLogs: AuditRepository) {}

  record(projectId: string, actorId: string, action: AuditAction): Promise<void> {
    return this.auditLogs.record(projectId, actorId, action);
  }

  async listForProject(projectId: string) {
    const logs = await this.auditLogs.listForProject(projectId);
    return logs.map((log) => ({
      id: log.id,
      actorId: log.actorId,
      action: log.action,
      createdAt: log.createdAt.toISOString(),
    }));
  }
}

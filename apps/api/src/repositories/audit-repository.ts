import type { PrismaClient } from "@prisma/client";
import type { AuditAction } from "@sscs/shared";
import type { AuditLogRecord } from "./records.js";

export interface AuditRepository {
  record(projectId: string, actorId: string, action: AuditAction): Promise<void>;
  listForProject(projectId: string): Promise<AuditLogRecord[]>;
}

export class PrismaAuditRepository implements AuditRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async record(
    projectId: string,
    actorId: string,
    action: AuditAction,
  ): Promise<void> {
    await this.prisma.auditLog.create({
      data: { projectId, actorId, action },
    });
  }

  async listForProject(projectId: string): Promise<AuditLogRecord[]> {
    const logs = await this.prisma.auditLog.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    });

    return logs.map((log) => ({
      id: log.id,
      actorId: log.actorId,
      action: log.action,
      createdAt: log.createdAt,
    }));
  }
}

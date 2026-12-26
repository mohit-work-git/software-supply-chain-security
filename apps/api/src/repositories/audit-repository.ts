import type { AuditAction } from "@sscs/shared";
import type { DatabaseClient } from "../db/prisma.js";
import type { Page, PageSlice } from "../http/pagination.js";
import type { AuditLogRecord } from "./records.js";

export interface AuditRepository {
  record(projectId: string, actorId: string, action: AuditAction): Promise<void>;
  listForProject(projectId: string, slice: PageSlice): Promise<Page<AuditLogRecord>>;
}

export class PrismaAuditRepository implements AuditRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async record(projectId: string, actorId: string, action: AuditAction): Promise<void> {
    await this.prisma.auditLog.create({ data: { projectId, actorId, action } });
  }

  async listForProject(projectId: string, slice: PageSlice): Promise<Page<AuditLogRecord>> {
    const where = { projectId };
    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: slice.skip,
        take: slice.take,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return {
      items: logs.map((log) => ({
        id: log.id,
        actorId: log.actorId,
        action: log.action,
        createdAt: log.createdAt,
      })),
      total,
    };
  }
}

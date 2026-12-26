import { AlertChannel } from "@sscs/shared";
import type { DatabaseClient } from "../db/prisma.js";
import type { Page, PageSlice } from "../http/pagination.js";
import { lookupFromNullable, type Lookup } from "./lookup.js";
import type { AlertRecord } from "./records.js";

export interface AlertRepository {
  listForUser(userId: string, slice: PageSlice): Promise<Page<AlertRecord>>;
  findById(alertId: string): Promise<Lookup<AlertRecord>>;
  create(input: {
    userId: string;
    findingId?: string;
    channel: typeof AlertChannel.IN_APP;
    title: string;
  }): Promise<void>;
  markRead(alertId: string, readAt: Date): Promise<AlertRecord>;
}

export class PrismaAlertRepository implements AlertRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async listForUser(userId: string, slice: PageSlice): Promise<Page<AlertRecord>> {
    const where = { userId, channel: AlertChannel.IN_APP };
    const [alerts, total] = await Promise.all([
      this.prisma.alert.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: slice.skip,
        take: slice.take,
      }),
      this.prisma.alert.count({ where }),
    ]);
    return { items: alerts.map(toAlertRecord), total };
  }

  async findById(alertId: string): Promise<Lookup<AlertRecord>> {
    const alert = await this.prisma.alert.findUnique({ where: { id: alertId } });
    return lookupFromNullable(alert ? toAlertRecord(alert) : null);
  }

  async create(input: {
    userId: string;
    findingId?: string;
    channel: typeof AlertChannel.IN_APP;
    title: string;
  }): Promise<void> {
    await this.prisma.alert.create({
      data: {
        userId: input.userId,
        findingId: input.findingId,
        channel: input.channel,
        title: input.title,
      },
    });
  }

  async markRead(alertId: string, readAt: Date): Promise<AlertRecord> {
    const alert = await this.prisma.alert.update({
      where: { id: alertId },
      data: { readAt },
    });
    return toAlertRecord(alert);
  }
}

function toAlertRecord(alert: {
  id: string;
  userId: string;
  findingId: string | null;
  channel: string;
  title: string;
  createdAt: Date;
  readAt: Date | null;
}): AlertRecord {
  return {
    id: alert.id,
    userId: alert.userId,
    findingId: alert.findingId,
    channel: alert.channel,
    title: alert.title,
    createdAt: alert.createdAt,
    readAt: alert.readAt,
  };
}

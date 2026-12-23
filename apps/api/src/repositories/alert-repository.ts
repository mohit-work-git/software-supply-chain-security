import type { PrismaClient } from "@prisma/client";
import { AlertChannel } from "@sscs/shared";
import { lookupFromNullable, type Lookup } from "./lookup.js";
import type { AlertRecord } from "./records.js";

export interface AlertRepository {
  listForUser(userId: string): Promise<AlertRecord[]>;
  findById(alertId: string): Promise<Lookup<AlertRecord>>;
  create(input: {
    userId: string;
    findingId?: string;
    channel: (typeof AlertChannel)[keyof typeof AlertChannel];
    title: string;
  }): Promise<void>;
  markRead(alertId: string, readAt: Date): Promise<AlertRecord>;
}

export class PrismaAlertRepository implements AlertRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listForUser(userId: string): Promise<AlertRecord[]> {
    const alerts = await this.prisma.alert.findMany({
      where: { userId, channel: AlertChannel.IN_APP },
      orderBy: { createdAt: "desc" },
    });

    return alerts.map(toAlertRecord);
  }

  async findById(alertId: string): Promise<Lookup<AlertRecord>> {
    const alert = await this.prisma.alert.findUnique({ where: { id: alertId } });
    return lookupFromNullable(alert ? toAlertRecord(alert) : null);
  }

  async create(input: {
    userId: string;
    findingId?: string;
    channel: (typeof AlertChannel)[keyof typeof AlertChannel];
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

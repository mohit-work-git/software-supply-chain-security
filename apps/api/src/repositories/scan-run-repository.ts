import type { PrismaClient } from "@prisma/client";
import { ScanStatus } from "@sscs/shared";
import type { ScanRunDetails, ScanRunRecord } from "./records.js";

export interface ScanRunRepository {
  recordSuccess(input: {
    projectId: string;
    startedAt: Date;
    queried: number;
    newFindings: number;
  }): Promise<ScanRunRecord>;
  recordFailure(input: {
    projectId: string;
    startedAt: Date;
    error: string;
  }): Promise<ScanRunRecord>;
  listForProject(projectId: string): Promise<ScanRunDetails[]>;
}

export class PrismaScanRunRepository implements ScanRunRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async recordSuccess(input: {
    projectId: string;
    startedAt: Date;
    queried: number;
    newFindings: number;
  }): Promise<ScanRunRecord> {
    const scan = await this.prisma.scanRun.create({
      data: {
        projectId: input.projectId,
        status: ScanStatus.SUCCESS,
        startedAt: input.startedAt,
        finishedAt: new Date(),
        queried: input.queried,
        newFindings: input.newFindings,
      },
    });

    return { id: scan.id };
  }

  async recordFailure(input: {
    projectId: string;
    startedAt: Date;
    error: string;
  }): Promise<ScanRunRecord> {
    const scan = await this.prisma.scanRun.create({
      data: {
        projectId: input.projectId,
        status: ScanStatus.FAILED,
        startedAt: input.startedAt,
        finishedAt: new Date(),
        error: input.error,
      },
    });

    return { id: scan.id };
  }

  async listForProject(projectId: string): Promise<ScanRunDetails[]> {
    const scans = await this.prisma.scanRun.findMany({
      where: { projectId },
      orderBy: { startedAt: "desc" },
    });

    return scans.map((scan) => ({
      id: scan.id,
      status: scan.status,
      startedAt: scan.startedAt,
      finishedAt: scan.finishedAt,
      error: scan.error,
      queried: scan.queried,
      newFindings: scan.newFindings,
    }));
  }
}

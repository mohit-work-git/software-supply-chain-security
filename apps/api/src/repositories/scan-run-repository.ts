import { ScanStatus } from "@sscs/shared";
import type { DatabaseClient } from "../db/prisma.js";
import type { Page, PageSlice } from "../http/pagination.js";
import type { ScanRunDetails, ScanRunRecord } from "./records.js";

export interface ScanRunRepository {
  recordSuccess(input: {
    projectId: string;
    startedAt: Date;
    queried: number;
    newFindings: number;
  }): Promise<ScanRunRecord>;
  recordFailure(input: { projectId: string; startedAt: Date; error: string }): Promise<ScanRunRecord>;
  listForProject(projectId: string, slice: PageSlice): Promise<Page<ScanRunDetails>>;
}

export class PrismaScanRunRepository implements ScanRunRepository {
  constructor(private readonly prisma: DatabaseClient) {}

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

  async listForProject(projectId: string, slice: PageSlice): Promise<Page<ScanRunDetails>> {
    const where = { projectId };
    const [scans, total] = await Promise.all([
      this.prisma.scanRun.findMany({
        where,
        orderBy: { startedAt: "desc" },
        skip: slice.skip,
        take: slice.take,
      }),
      this.prisma.scanRun.count({ where }),
    ]);
    return {
      items: scans.map((scan) => ({
        id: scan.id,
        status: scan.status,
        startedAt: scan.startedAt,
        finishedAt: scan.finishedAt,
        error: scan.error,
        queried: scan.queried,
        newFindings: scan.newFindings,
      })),
      total,
    };
  }
}

import { FindingStatus } from "@sscs/shared";
import type { DatabaseClient } from "../db/prisma.js";
import type { Page, PageSlice } from "../http/pagination.js";
import { toFindingDetails } from "./finding-mapper.js";
import { lookupFromNullable, type Lookup } from "./lookup.js";
import type {
  CreatedFindingRecord,
  FindingDetails,
  FindingListFilters,
  NewOpenFinding,
  ScanFindingRecord,
} from "./records.js";

export interface FindingRepository {
  listForDependencies(dependencyIds: string[]): Promise<ScanFindingRecord[]>;
  createOpenMany(findings: NewOpenFinding[]): Promise<CreatedFindingRecord[]>;
  touch(findingIds: string[], seenAt: Date): Promise<void>;
  reopen(findingIds: string[], seenAt: Date): Promise<void>;
  markResolvedMany(findingIds: string[]): Promise<void>;
  listCurrentForProject(
    projectId: string,
    filters: FindingListFilters,
    slice: PageSlice,
  ): Promise<Page<FindingDetails>>;
  findById(findingId: string): Promise<Lookup<FindingDetails>>;
  updateStatus(findingId: string, status: FindingDetails["status"]): Promise<FindingDetails>;
}

export class PrismaFindingRepository implements FindingRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async listForDependencies(dependencyIds: string[]): Promise<ScanFindingRecord[]> {
    if (dependencyIds.length === 0) {
      return [];
    }

    const findings = await this.prisma.finding.findMany({
      where: { dependencyId: { in: dependencyIds } },
      include: { advisory: true },
    });
    return findings.map((finding) => ({
      id: finding.id,
      dependencyId: finding.dependencyId,
      advisoryId: finding.advisoryId,
      osvId: finding.advisory.osvId,
      status: finding.status,
    }));
  }

  async createOpenMany(findings: NewOpenFinding[]): Promise<CreatedFindingRecord[]> {
    if (findings.length === 0) {
      return [];
    }

    return this.prisma.finding.createManyAndReturn({
      data: findings.map((finding) => ({
        dependencyId: finding.dependencyId,
        advisoryId: finding.advisoryId,
        status: FindingStatus.OPEN,
        firstSeen: finding.seenAt,
        lastSeen: finding.seenAt,
      })),
      select: { id: true, dependencyId: true, advisoryId: true },
    });
  }

  async touch(findingIds: string[], seenAt: Date): Promise<void> {
    if (findingIds.length === 0) {
      return;
    }
    await this.prisma.finding.updateMany({
      where: { id: { in: findingIds } },
      data: { lastSeen: seenAt },
    });
  }

  async reopen(findingIds: string[], seenAt: Date): Promise<void> {
    if (findingIds.length === 0) {
      return;
    }
    await this.prisma.finding.updateMany({
      where: { id: { in: findingIds } },
      data: { lastSeen: seenAt, status: FindingStatus.OPEN },
    });
  }

  async markResolvedMany(findingIds: string[]): Promise<void> {
    if (findingIds.length === 0) {
      return;
    }
    await this.prisma.finding.updateMany({
      where: { id: { in: findingIds } },
      data: { status: FindingStatus.RESOLVED },
    });
  }

  async listCurrentForProject(
    projectId: string,
    filters: FindingListFilters,
    slice: PageSlice,
  ) {
    const where = {
      dependency: {
        projectId,
        isCurrent: true,
        ...(filters.scope ? { scope: filters.scope } : {}),
        ...(filters.packageName ? { packageName: filters.packageName } : {}),
      },
      ...(filters.status ? { status: filters.status } : {}),
    };
    const [findings, total] = await Promise.all([
      this.prisma.finding.findMany({
        where,
        include: { dependency: true, advisory: true },
        orderBy: [{ dependency: { scope: "desc" } }, { dependency: { packageName: "asc" } }],
        skip: slice.skip,
        take: slice.take,
      }),
      this.prisma.finding.count({ where }),
    ]);
    return { items: findings.map(toFindingDetails), total };
  }

  async findById(findingId: string) {
    const finding = await this.prisma.finding.findUnique({
      where: { id: findingId },
      include: { dependency: true, advisory: true },
    });
    return lookupFromNullable(finding ? toFindingDetails(finding) : null);
  }

  async updateStatus(findingId: string, status: FindingDetails["status"]) {
    const finding = await this.prisma.finding.update({
      where: { id: findingId },
      data: { status },
      include: { dependency: true, advisory: true },
    });
    return toFindingDetails(finding);
  }
}

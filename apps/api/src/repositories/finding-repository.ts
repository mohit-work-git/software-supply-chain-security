import { FindingStatus } from "@sscs/shared";
import type { DatabaseClient } from "../db/prisma.js";
import type { Page, PageSlice } from "../http/pagination.js";
import { toFindingDetails } from "./finding-mapper.js";
import { lookupFromNullable, type Lookup } from "./lookup.js";
import type {
  FindingDetails,
  FindingListFilters,
  OpenFindingRecord,
} from "./records.js";

export interface FindingRepository {
  findByDependencyAndAdvisory(
    dependencyId: string,
    advisoryId: string,
  ): Promise<Lookup<{ id: string; status: FindingDetails["status"] }>>;
  createOpen(dependencyId: string, advisoryId: string, seenAt: Date): Promise<{ id: string }>;
  refresh(findingId: string, seenAt: Date, status: FindingDetails["status"]): Promise<void>;
  listUnresolvedForDependency(dependencyId: string): Promise<OpenFindingRecord[]>;
  markResolved(findingId: string): Promise<void>;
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

  async findByDependencyAndAdvisory(dependencyId: string, advisoryId: string) {
    const finding = await this.prisma.finding.findUnique({
      where: { dependencyId_advisoryId: { dependencyId, advisoryId } },
    });
    return lookupFromNullable(finding ? { id: finding.id, status: finding.status } : null);
  }

  async createOpen(dependencyId: string, advisoryId: string, seenAt: Date) {
    const finding = await this.prisma.finding.create({
      data: {
        dependencyId,
        advisoryId,
        status: FindingStatus.OPEN,
        firstSeen: seenAt,
        lastSeen: seenAt,
      },
    });
    return { id: finding.id };
  }

  async refresh(findingId: string, seenAt: Date, status: FindingDetails["status"]) {
    await this.prisma.finding.update({
      where: { id: findingId },
      data: { lastSeen: seenAt, status },
    });
  }

  async listUnresolvedForDependency(dependencyId: string): Promise<OpenFindingRecord[]> {
    const findings = await this.prisma.finding.findMany({
      where: {
        dependencyId,
        status: { in: [FindingStatus.OPEN, FindingStatus.IGNORED, FindingStatus.FIXED] },
      },
      include: { advisory: true },
    });
    return findings.map((finding) => ({ id: finding.id, osvId: finding.advisory.osvId }));
  }

  async markResolved(findingId: string) {
    await this.prisma.finding.update({
      where: { id: findingId },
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

import type { Prisma } from "../db/prisma-client.js";
import { ApprovalStatus } from "@sscs/shared";
import { ERROR_MESSAGES } from "../constants/index.js";
import type { DatabaseClient } from "../db/prisma.js";
import type { Page, PageSlice } from "../http/pagination.js";
import { lookupFromNullable, missing, type Lookup } from "./lookup.js";
import type { CreatedPackageChangeRecord, PackageChangeRecord } from "./records.js";

export interface PackageChangeRepository {
  listForUser(userId: string, slice: PageSlice): Promise<Page<PackageChangeRecord>>;
  findById(approvalId: string): Promise<Lookup<PackageChangeRecord>>;
  create(input: {
    projectId: string;
    requesterId: string;
    packageJson: Record<string, unknown>;
    packageLock?: Record<string, unknown>;
  }): Promise<CreatedPackageChangeRecord>;
  decide(input: {
    approvalId: string;
    ownerId: string;
    status: typeof ApprovalStatus.APPROVED | typeof ApprovalStatus.REJECTED;
    decidedAt: Date;
  }): Promise<Lookup<PackageChangeRecord>>;
}

export class PrismaPackageChangeRepository implements PackageChangeRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async listForUser(userId: string, slice: PageSlice): Promise<Page<PackageChangeRecord>> {
    const where = {
      status: ApprovalStatus.PENDING,
      OR: [{ requesterId: userId }, { project: { ownerId: userId } }],
    };
    const [requests, total] = await Promise.all([
      this.prisma.packageChangeRequest.findMany({
        where,
        include: { project: true, requester: true },
        orderBy: { createdAt: "desc" },
        skip: slice.skip,
        take: slice.take,
      }),
      this.prisma.packageChangeRequest.count({ where }),
    ]);
    return { items: requests.map(toPackageChangeRecord), total };
  }

  async findById(approvalId: string): Promise<Lookup<PackageChangeRecord>> {
    const request = await this.prisma.packageChangeRequest.findUnique({
      where: { id: approvalId },
      include: { project: true, requester: true },
    });
    return lookupFromNullable(request ? toPackageChangeRecord(request) : null);
  }

  async create(input: {
    projectId: string;
    requesterId: string;
    packageJson: Record<string, unknown>;
    packageLock?: Record<string, unknown>;
  }): Promise<CreatedPackageChangeRecord> {
    const created = await this.prisma.packageChangeRequest.create({
      data: {
        projectId: input.projectId,
        requesterId: input.requesterId,
        packageJson: input.packageJson as Prisma.InputJsonValue,
        packageLock: input.packageLock as Prisma.InputJsonValue | undefined,
      },
      include: { project: { include: { owner: true } }, requester: true },
    });

    return {
      ...toPackageChangeRecord(created),
      project: {
        name: created.project.name,
        ownerId: created.project.ownerId,
        owner: { email: created.project.owner.email },
      },
    };
  }

  async decide(input: {
    approvalId: string;
    ownerId: string;
    status: typeof ApprovalStatus.APPROVED | typeof ApprovalStatus.REJECTED;
    decidedAt: Date;
  }): Promise<Lookup<PackageChangeRecord>> {
    const updated = await this.prisma.packageChangeRequest.updateMany({
      where: { id: input.approvalId, status: ApprovalStatus.PENDING },
      data: {
        status: input.status,
        decidedById: input.ownerId,
        decidedAt: input.decidedAt,
      },
    });
    if (updated.count !== 1) {
      return missing;
    }

    return this.findById(input.approvalId);
  }
}

function toPackageChangeRecord(request: {
  id: string;
  projectId: string;
  requesterId: string;
  status: PackageChangeRecord["status"];
  createdAt: Date;
  decidedAt: Date | null;
  packageJson: Prisma.JsonValue;
  packageLock: Prisma.JsonValue | null;
  project: { name: string; ownerId: string };
  requester: { email: string };
}): PackageChangeRecord {
  return {
    id: request.id,
    projectId: request.projectId,
    requesterId: request.requesterId,
    status: request.status,
    createdAt: request.createdAt,
    decidedAt: request.decidedAt,
    packageJson: asObject(request.packageJson),
    packageLock: request.packageLock === null ? null : asObject(request.packageLock),
    project: { name: request.project.name, ownerId: request.project.ownerId },
    requester: { email: request.requester.email },
  };
}

function asObject(value: Prisma.JsonValue): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  throw new Error(ERROR_MESSAGES.PACKAGE_CHANGE_PAYLOAD_INVALID);
}

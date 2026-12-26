import { ContributorPackagePermission, MemberRole } from "@sscs/shared";
import type { DatabaseClient } from "../db/prisma.js";
import type { Page, PageSlice } from "../http/pagination.js";
import { lookupFromNullable, missing, type Lookup } from "./lookup.js";
import type {
  ActiveProjectRecord,
  MembershipRecord,
  ProjectMemberRecord,
  ProjectRecord,
  ProjectWithOwner,
} from "./records.js";

export interface ProjectRepository {
  findById(projectId: string): Promise<Lookup<ProjectRecord>>;
  findByIdWithOwner(projectId: string): Promise<Lookup<ProjectWithOwner>>;
  findByOwnerAndName(ownerId: string, name: string): Promise<Lookup<ProjectRecord>>;
  findByInviteKey(inviteKey: string): Promise<Lookup<ProjectRecord>>;
  readInvite(projectId: string): Promise<{ inviteKey: string; expiresAt: Date | null } | null>;
  createWithOwnerMembership(input: {
    ownerId: string;
    name: string;
    contributorPackagePermission: ContributorPackagePermission;
  }): Promise<ProjectRecord>;
  listForMember(userId: string, slice: PageSlice): Promise<Page<ProjectRecord>>;
  rename(projectId: string, name: string): Promise<ProjectRecord>;
  archive(projectId: string): Promise<ProjectRecord>;
  delete(projectId: string): Promise<void>;
  deleteOwnedBy(ownerId: string): Promise<void>;
  saveInviteKey(
    projectId: string,
    inviteKey: string,
    expiresAt: Date,
  ): Promise<{ inviteKey: string; expiresAt: Date }>;
  listMembers(projectId: string, slice: PageSlice): Promise<Page<ProjectMemberRecord>>;
  removeMember(projectId: string, userId: string): Promise<void>;
  findMembership(projectId: string, userId: string): Promise<Lookup<MembershipRecord>>;
  upsertContributor(projectId: string, userId: string): Promise<void>;
  listActive(): Promise<ActiveProjectRecord[]>;
}

export class PrismaProjectRepository implements ProjectRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async findById(projectId: string): Promise<Lookup<ProjectRecord>> {
    const project = await this.prisma.project.findUnique({ where: { id: projectId } });
    return lookupFromNullable(project ? toProjectRecord(project) : null);
  }

  async findByIdWithOwner(projectId: string): Promise<Lookup<ProjectWithOwner>> {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: { owner: true },
    });

    if (!project) {
      return missing;
    }

    return lookupFromNullable({
      ...toProjectRecord(project),
      owner: { id: project.owner.id, email: project.owner.email },
    });
  }

  async findByInviteKey(inviteKey: string): Promise<Lookup<ProjectRecord>> {
    const project = await this.prisma.project.findUnique({ where: { inviteKey } });
    return lookupFromNullable(project ? toProjectRecord(project) : null);
  }

  async findByOwnerAndName(ownerId: string, name: string): Promise<Lookup<ProjectRecord>> {
    const project = await this.prisma.project.findUnique({
      where: { ownerId_name: { ownerId, name } },
    });
    return lookupFromNullable(project ? toProjectRecord(project) : null);
  }

  async createWithOwnerMembership(input: {
    ownerId: string;
    name: string;
    contributorPackagePermission: ContributorPackagePermission;
  }): Promise<ProjectRecord> {
    const project = await this.prisma.project.create({
      data: {
        ownerId: input.ownerId,
        name: input.name,
        contributorPackagePermission: input.contributorPackagePermission,
        members: { create: { userId: input.ownerId, role: MemberRole.OWNER } },
      },
    });
    return toProjectRecord(project);
  }

  async listForMember(userId: string, slice: PageSlice): Promise<Page<ProjectRecord>> {
    const where = { userId };
    const [memberships, total] = await Promise.all([
      this.prisma.projectMember.findMany({
        where,
        include: { project: true },
        orderBy: { project: { createdAt: "desc" } },
        skip: slice.skip,
        take: slice.take,
      }),
      this.prisma.projectMember.count({ where }),
    ]);
    return {
      items: memberships.map((membership) => toProjectRecord(membership.project)),
      total,
    };
  }

  async rename(projectId: string, name: string): Promise<ProjectRecord> {
    const project = await this.prisma.project.update({ where: { id: projectId }, data: { name } });
    return toProjectRecord(project);
  }

  async archive(projectId: string): Promise<ProjectRecord> {
    const project = await this.prisma.project.update({
      where: { id: projectId },
      data: { archived: true },
    });
    return toProjectRecord(project);
  }

  async delete(projectId: string): Promise<void> {
    await this.prisma.project.delete({ where: { id: projectId } });
  }

  async deleteOwnedBy(ownerId: string): Promise<void> {
    await this.prisma.project.deleteMany({ where: { ownerId } });
  }

  async readInvite(
    projectId: string,
  ): Promise<{ inviteKey: string; expiresAt: Date | null } | null> {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { inviteKey: true, inviteKeyExpiresAt: true },
    });

    if (!project?.inviteKey) {
      return null;
    }

    return { inviteKey: project.inviteKey, expiresAt: project.inviteKeyExpiresAt };
  }

  async saveInviteKey(
    projectId: string,
    inviteKey: string,
    expiresAt: Date,
  ): Promise<{ inviteKey: string; expiresAt: Date }> {
    const project = await this.prisma.project.update({
      where: { id: projectId },
      data: { inviteKey, inviteKeyExpiresAt: expiresAt },
    });

    return {
      inviteKey: project.inviteKey ?? inviteKey,
      expiresAt: project.inviteKeyExpiresAt ?? expiresAt,
    };
  }

  async listMembers(
    projectId: string,
    slice: PageSlice,
  ): Promise<Page<ProjectMemberRecord>> {
    const where = { projectId };
    const [members, total] = await Promise.all([
      this.prisma.projectMember.findMany({
        where,
        include: { user: true },
        orderBy: { user: { email: "asc" } },
        skip: slice.skip,
        take: slice.take,
      }),
      this.prisma.projectMember.count({ where }),
    ]);

    return {
      items: members.map((member) => ({
        userId: member.userId,
        name: member.user.name,
        email: member.user.email,
        role: member.role,
      })),
      total,
    };
  }

  async removeMember(projectId: string, userId: string): Promise<void> {
    await this.prisma.projectMember.delete({
      where: { projectId_userId: { projectId, userId } },
    });
  }

  async findMembership(
    projectId: string,
    userId: string,
  ): Promise<Lookup<MembershipRecord>> {
    const membership = await this.prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
      include: { project: true },
    });

    if (!membership) {
      return missing;
    }

    return lookupFromNullable({
      role: membership.role,
      project: toProjectRecord(membership.project),
    });
  }

  async upsertContributor(projectId: string, userId: string): Promise<void> {
    await this.prisma.projectMember.create({
      data: { projectId, userId, role: MemberRole.CONTRIBUTOR },
    });
  }

  async listActive(): Promise<ActiveProjectRecord[]> {
    return this.prisma.project.findMany({
      where: { archived: false },
      select: { id: true, ownerId: true },
    });
  }
}

function toProjectRecord(project: {
  id: string;
  ownerId: string;
  name: string;
  ecosystem: string;
  archived: boolean;
  contributorPackagePermission: ContributorPackagePermission;
  createdAt: Date;
  updatedAt: Date;
}): ProjectRecord {
  return {
    id: project.id,
    ownerId: project.ownerId,
    name: project.name,
    ecosystem: project.ecosystem,
    archived: project.archived,
    contributorPackagePermission: project.contributorPackagePermission,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

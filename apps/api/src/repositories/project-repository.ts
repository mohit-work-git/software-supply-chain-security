import type { PrismaClient } from "@prisma/client";
import { ContributorPackagePermission, FindingStatus, MemberRole } from "@sscs/shared";
import { lookupFromNullable, missing, type Lookup } from "./lookup.js";
import type {
  ActiveProjectRecord,
  InventoryProject,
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
    contributorPackagePermission: (typeof ContributorPackagePermission)[keyof typeof ContributorPackagePermission];
  }): Promise<ProjectRecord>;
  listForMember(userId: string): Promise<ProjectRecord[]>;
  rename(projectId: string, name: string): Promise<ProjectRecord>;
  archive(projectId: string): Promise<ProjectRecord>;
  delete(projectId: string): Promise<void>;
  deleteOwnedBy(ownerId: string): Promise<void>;
  readInviteKey(projectId: string): Promise<string | null>;
  saveInviteKey(
    projectId: string,
    inviteKey: string,
    expiresAt: Date,
  ): Promise<{ inviteKey: string; expiresAt: Date }>;
  listMembers(projectId: string): Promise<ProjectMemberRecord[]>;
  removeMember(projectId: string, userId: string): Promise<void>;
  findMembership(projectId: string, userId: string): Promise<Lookup<MembershipRecord>>;
  upsertContributor(projectId: string, userId: string): Promise<void>;
  listActive(): Promise<ActiveProjectRecord[]>;
  listInventoryForUser(userId: string): Promise<InventoryProject[]>;
}

export class PrismaProjectRepository implements ProjectRepository {
  constructor(private readonly prisma: PrismaClient) {}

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

  async findByOwnerAndName(
    ownerId: string,
    name: string,
  ): Promise<Lookup<ProjectRecord>> {
    const project = await this.prisma.project.findUnique({
      where: { ownerId_name: { ownerId, name } },
    });
    return lookupFromNullable(project ? toProjectRecord(project) : null);
  }

  async createWithOwnerMembership(input: {
    ownerId: string;
    name: string;
    contributorPackagePermission: (typeof ContributorPackagePermission)[keyof typeof ContributorPackagePermission];
  }): Promise<ProjectRecord> {
    const project = await this.prisma.project.create({
      data: {
        ownerId: input.ownerId,
        name: input.name,
        contributorPackagePermission: input.contributorPackagePermission,
        members: {
          create: { userId: input.ownerId, role: MemberRole.OWNER },
        },
      },
    });

    return toProjectRecord(project);
  }

  async listForMember(userId: string): Promise<ProjectRecord[]> {
    const memberships = await this.prisma.projectMember.findMany({
      where: { userId },
      include: { project: true },
      orderBy: { project: { createdAt: "desc" } },
    });

    return memberships.map((membership) => toProjectRecord(membership.project));
  }

  async rename(projectId: string, name: string): Promise<ProjectRecord> {
    const project = await this.prisma.project.update({
      where: { id: projectId },
      data: { name },
    });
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

  async readInviteKey(projectId: string): Promise<string | null> {
    const invite = await this.readInvite(projectId);
    return invite?.inviteKey ?? null;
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

  async listMembers(projectId: string): Promise<ProjectMemberRecord[]> {
    const members = await this.prisma.projectMember.findMany({
      where: { projectId },
      include: { user: true },
      orderBy: { user: { email: "asc" } },
    });

    return members.map((member) => ({
      userId: member.userId,
      name: member.user.name,
      email: member.user.email,
      role: member.role,
    }));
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
    await this.prisma.projectMember.upsert({
      where: { projectId_userId: { projectId, userId } },
      update: { role: MemberRole.CONTRIBUTOR },
      create: { projectId, userId, role: MemberRole.CONTRIBUTOR },
    });
  }

  async listActive(): Promise<ActiveProjectRecord[]> {
    return this.prisma.project.findMany({
      where: { archived: false },
      select: { id: true, ownerId: true },
    });
  }

  async listInventoryForUser(userId: string): Promise<InventoryProject[]> {
    const memberships = await this.prisma.projectMember.findMany({
      where: { userId },
      include: {
        project: {
          include: {
            dependencies: {
              where: { isCurrent: true },
              include: {
                findings: {
                  where: { status: FindingStatus.OPEN },
                  include: { advisory: true },
                },
              },
            },
          },
        },
      },
    });

    return memberships.map((membership) => ({
      name: membership.project.name,
      dependencies: membership.project.dependencies.map((dependency) => ({
        packageName: dependency.packageName,
        resolvedVersion: dependency.resolvedVersion,
        openFindings: dependency.findings.map((finding) => ({
          osvId: finding.advisory.osvId,
          summary: finding.advisory.summary,
        })),
      })),
    }));
  }
}

function toProjectRecord(project: {
  id: string;
  ownerId: string;
  name: string;
  ecosystem: string;
  archived: boolean;
  contributorPackagePermission: (typeof ContributorPackagePermission)[keyof typeof ContributorPackagePermission];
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

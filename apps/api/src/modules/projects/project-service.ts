import type { ContributorPackagePermission } from "@sscs/shared";
import { AuditAction, MemberRole } from "@sscs/shared";
import type { INotificationService } from "../../adapters/email/notification-service.js";
import {
  createInviteKey,
  inviteKeyExpiry,
  isInviteKeyExpired,
} from "../../crypto/invite-key.js";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../errors/app-error.js";
import type { ProjectRepository } from "../../repositories/project-repository.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import type { AuditService } from "../audit/audit-service.js";
import type { ProjectAccessService } from "./project-access.js";

type CreateProjectInput = {
  name: string;
  contributorPackagePermission: ContributorPackagePermission;
};

export type ProjectServiceDependencies = {
  projects: ProjectRepository;
  users: UserRepository;
  projectAccess: ProjectAccessService;
  auditService: AuditService;
  emailNotificationService: INotificationService;
};

export class ProjectService {
  constructor(private readonly deps: ProjectServiceDependencies) {}

  async create(ownerId: string, input: CreateProjectInput) {
    const existing = await this.deps.projects.findByOwnerAndName(ownerId, input.name);

    if (existing.found) {
      throw new ConflictError("A project with that name already exists");
    }

    const project = await this.deps.projects.createWithOwnerMembership({
      ownerId,
      name: input.name,
      contributorPackagePermission: input.contributorPackagePermission,
    });
    await this.rotateInviteKey(project.id);

    await this.deps.auditService.record(project.id, ownerId, AuditAction.PROJECT_CREATED);
    return this.toProjectDto(project);
  }

  async listForUser(userId: string) {
    const projects = await this.deps.projects.listForMember(userId);
    return projects.map((project) => this.toProjectDto(project));
  }

  async getForUser(projectId: string, userId: string) {
    await this.deps.projectAccess.requireMember(projectId, userId);
    const projectLookup = await this.deps.projects.findById(projectId);

    if (!projectLookup.found) {
      throw new NotFoundError("Project not found");
    }

    return this.toProjectDto(projectLookup.record);
  }

  async rename(projectId: string, userId: string, name: string) {
    await this.deps.projectAccess.requireOwner(projectId, userId);
    const project = await this.deps.projects.rename(projectId, name);
    return this.toProjectDto(project);
  }

  async inviteContributor(projectId: string, ownerId: string, email: string) {
    await this.deps.projectAccess.requireOwner(projectId, ownerId);
    const contributorLookup = await this.deps.users.findByEmail(email);

    if (!contributorLookup.found) {
      throw new NotFoundError("Contributor account not found");
    }

    const contributor = contributorLookup.record;
    await this.deps.projects.upsertContributor(projectId, contributor.id);
    await this.deps.auditService.record(projectId, ownerId, AuditAction.CONTRIBUTOR_INVITED);

    return {
      projectId,
      userId: contributor.id,
      email: contributor.email,
      role: MemberRole.CONTRIBUTOR,
    };
  }

  async listContributors(projectId: string, userId: string) {
    await this.deps.projectAccess.requireMember(projectId, userId);
    return this.deps.projects.listMembers(projectId);
  }

  async removeContributor(projectId: string, ownerId: string, contributorId: string) {
    await this.deps.projectAccess.requireOwner(projectId, ownerId);
    const membership = await this.deps.projects.findMembership(projectId, contributorId);

    if (!membership.found) {
      throw new NotFoundError("Contributor not found");
    }

    if (membership.record.role === MemberRole.OWNER) {
      throw new ForbiddenError("The project owner cannot be removed");
    }

    await this.deps.projects.removeMember(projectId, contributorId);
  }

  async getInviteKey(projectId: string, ownerId: string) {
    const access = await this.deps.projectAccess.requireOwner(projectId, ownerId);
    const invite = await this.ensureInviteKey(projectId);
    return {
      projectId,
      projectName: access.name,
      inviteKey: invite.inviteKey,
      expiresAt: invite.expiresAt.toISOString(),
    };
  }

  async rotateInviteKeyForOwner(projectId: string, ownerId: string) {
    const access = await this.deps.projectAccess.requireOwner(projectId, ownerId);
    const invite = await this.rotateInviteKey(projectId);
    return {
      projectId,
      projectName: access.name,
      inviteKey: invite.inviteKey,
      expiresAt: invite.expiresAt.toISOString(),
    };
  }

  async emailInviteKey(projectId: string, ownerId: string, email: string) {
    const access = await this.deps.projectAccess.requireOwner(projectId, ownerId);
    const invite = await this.ensureInviteKey(projectId);

    await this.deps.emailNotificationService.send({
      toEmail: email,
      title: `Invite key for ${access.name}`,
      body: `Use this invite key to join ${access.name}: ${invite.inviteKey}. It expires at ${invite.expiresAt.toISOString()}.`,
    });
    await this.deps.auditService.record(projectId, ownerId, AuditAction.CONTRIBUTOR_INVITED);

    return {
      projectId,
      email,
      inviteKey: invite.inviteKey,
      expiresAt: invite.expiresAt.toISOString(),
    };
  }

  async joinWithInviteKey(userId: string, inviteKey: string) {
    const projectLookup = await this.deps.projects.findByInviteKey(inviteKey);

    if (!projectLookup.found) {
      throw new NotFoundError("Invite key is invalid");
    }

    const project = projectLookup.record;
    const invite = await this.deps.projects.readInvite(project.id);

    if (!invite || isInviteKeyExpired(invite.expiresAt, new Date())) {
      throw new NotFoundError("Invite key is invalid");
    }
    const membership = await this.deps.projects.findMembership(project.id, userId);

    if (membership.found) {
      throw new ConflictError("You already belong to this project");
    }

    if (project.ownerId === userId) {
      throw new ForbiddenError("The project owner is already a member");
    }

    await this.deps.projects.upsertContributor(project.id, userId);
    return {
      projectId: project.id,
      userId,
      role: MemberRole.CONTRIBUTOR,
    };
  }

  async archive(projectId: string, userId: string) {
    await this.deps.projectAccess.requireOwner(projectId, userId);
    const project = await this.deps.projects.archive(projectId);
    return this.toProjectDto(project);
  }

  async delete(projectId: string, userId: string) {
    await this.deps.projectAccess.requireOwner(projectId, userId);
    await this.deps.projects.delete(projectId);
  }

  private async ensureInviteKey(projectId: string) {
    const existing = await this.deps.projects.readInvite(projectId);
    if (existing && !isInviteKeyExpired(existing.expiresAt, new Date()) && existing.expiresAt) {
      return { inviteKey: existing.inviteKey, expiresAt: existing.expiresAt };
    }

    return this.rotateInviteKey(projectId);
  }

  private rotateInviteKey(projectId: string) {
    return this.deps.projects.saveInviteKey(
      projectId,
      createInviteKey(),
      inviteKeyExpiry(new Date()),
    );
  }

  private toProjectDto(project: {
    id: string;
    name: string;
    ecosystem: string;
    archived: boolean;
    contributorPackagePermission: string;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: project.id,
      name: project.name,
      ecosystem: project.ecosystem,
      archived: project.archived,
      contributorPackagePermission: project.contributorPackagePermission,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
    };
  }
}

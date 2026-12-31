import type { ContributorPackagePermission, ProjectDto } from "@sscs/shared";
import { AuditAction, MemberRole } from "@sscs/shared";
import type { INotificationService } from "../../adapters/email/notification-service.js";
import { ERROR_MESSAGES } from "../../constants/index.js";
import {
  createInviteKey,
  inviteKeyExpiry,
  isInviteKeyExpired,
} from "../../crypto/invite-key.js";
import type { InviteKeyProtector } from "../../crypto/invite-key-protector.js";
import { ConflictError, ForbiddenError, NotFoundError } from "../../errors/app-error.js";
import {
  toPageSlice,
  toPaginated,
  type PaginationQuery,
} from "../../http/pagination.js";
import type { ProjectRepository } from "../../repositories/project-repository.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import type { AuditService } from "../audit/audit-service.js";
import { PROJECT_EMAIL } from "./project-constants.js";
import type { ProjectAccessService } from "./project-access.js";

export type ProjectServiceDependencies = {
  projects: ProjectRepository;
  users: UserRepository;
  projectAccess: ProjectAccessService;
  auditService: AuditService;
  emailNotificationService: INotificationService;
  inviteKeyProtector: InviteKeyProtector;
};

export class ProjectService {
  constructor(private readonly deps: ProjectServiceDependencies) {}

  async create(ownerId: string, input: { name: string; contributorPackagePermission: ContributorPackagePermission }) {
    const existing = await this.deps.projects.findByOwnerAndName(ownerId, input.name);
    if (existing.found) {
      throw new ConflictError(ERROR_MESSAGES.PROJECT_NAME_TAKEN);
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

  async listForUser(userId: string, query: PaginationQuery) {
    const page = await this.deps.projects.listForMember(userId, toPageSlice(query));
    return toPaginated(
      { items: page.items.map((project) => this.toProjectDto(project)), total: page.total },
      query,
    );
  }

  async getForUser(projectId: string, userId: string) {
    await this.deps.projectAccess.requireMember(projectId, userId);
    const projectLookup = await this.deps.projects.findById(projectId);
    if (!projectLookup.found) {
      throw new NotFoundError(ERROR_MESSAGES.PROJECT_NOT_FOUND);
    }
    return this.toProjectDto(projectLookup.record);
  }

  async rename(projectId: string, userId: string, name: string) {
    await this.deps.projectAccess.requireWritableOwner(projectId, userId);
    const current = await this.deps.projects.findById(projectId);
    if (!current.found) {
      throw new NotFoundError(ERROR_MESSAGES.PROJECT_NOT_FOUND);
    }
    if (current.record.name === name) {
      return this.toProjectDto(current.record);
    }
    const renamed = await this.deps.projects.rename(projectId, name);
    await this.deps.auditService.record(projectId, userId, AuditAction.PROJECT_RENAMED);
    return this.toProjectDto(renamed);
  }

  async inviteContributor(projectId: string, ownerId: string, email: string) {
    await this.deps.projectAccess.requireWritableOwner(projectId, ownerId);
    const contributorLookup = await this.deps.users.findByEmail(email);
    if (!contributorLookup.found) {
      throw new NotFoundError(ERROR_MESSAGES.CONTRIBUTOR_NOT_FOUND);
    }
    return this.emailInviteKey(projectId, ownerId, contributorLookup.record.email);
  }

  async listContributors(projectId: string, userId: string, query: PaginationQuery) {
    await this.deps.projectAccess.requireMember(projectId, userId);
    return toPaginated(await this.deps.projects.listMembers(projectId, toPageSlice(query)), query);
  }

  async removeContributor(projectId: string, ownerId: string, contributorId: string) {
    await this.deps.projectAccess.requireWritableOwner(projectId, ownerId);
    const membership = await this.deps.projects.findMembership(projectId, contributorId);
    if (!membership.found) {
      throw new NotFoundError(ERROR_MESSAGES.MEMBERSHIP_NOT_FOUND);
    }
    if (membership.record.role === MemberRole.OWNER) {
      throw new ForbiddenError(ERROR_MESSAGES.OWNER_CANNOT_BE_REMOVED);
    }
    await this.deps.projects.removeMember(projectId, contributorId);
    await this.deps.auditService.record(projectId, ownerId, AuditAction.CONTRIBUTOR_REMOVED);
  }

  async getInviteKey(projectId: string, ownerId: string) {
    const access = await this.deps.projectAccess.requireWritableOwner(projectId, ownerId);
    const invite = await this.ensureInviteKey(projectId);
    return {
      projectId,
      projectName: access.name,
      inviteKey: invite.inviteKey,
      expiresAt: invite.expiresAt.toISOString(),
    };
  }

  async rotateInviteKeyForOwner(projectId: string, ownerId: string) {
    const access = await this.deps.projectAccess.requireWritableOwner(projectId, ownerId);
    const invite = await this.rotateInviteKey(projectId);
    await this.deps.auditService.record(projectId, ownerId, AuditAction.INVITE_KEY_ROTATED);
    return {
      projectId,
      projectName: access.name,
      inviteKey: invite.inviteKey,
      expiresAt: invite.expiresAt.toISOString(),
    };
  }

  async emailInviteKey(projectId: string, ownerId: string, email: string) {
    const access = await this.deps.projectAccess.requireWritableOwner(projectId, ownerId);
    await this.assertCanInvite(projectId, ownerId, email);
    const invite = await this.ensureInviteKey(projectId);
    const expiresAt = invite.expiresAt.toISOString();
    await this.deps.emailNotificationService.send({
      toEmail: email,
      title: PROJECT_EMAIL.inviteTitle(access.name),
      body: PROJECT_EMAIL.inviteBody(access.name, invite.inviteKey, expiresAt),
      html: PROJECT_EMAIL.inviteHtml(access.name, invite.inviteKey, expiresAt),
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
    const projectLookup = await this.findProjectByInviteKey(inviteKey);
    if (!projectLookup.found) {
      throw new NotFoundError(ERROR_MESSAGES.INVALID_INVITE_KEY);
    }

    const project = projectLookup.record;
    if (project.archived) {
      throw new NotFoundError(ERROR_MESSAGES.INVALID_INVITE_KEY);
    }

    const invite = await this.deps.projects.readInvite(project.id);
    if (!invite || isInviteKeyExpired(invite.expiresAt, new Date())) {
      throw new NotFoundError(ERROR_MESSAGES.INVALID_INVITE_KEY);
    }

    if (project.ownerId === userId) {
      throw new ForbiddenError(ERROR_MESSAGES.OWNER_ALREADY_MEMBER);
    }
    const membership = await this.deps.projects.findMembership(project.id, userId);
    if (membership.found) {
      throw new ConflictError(ERROR_MESSAGES.ALREADY_MEMBER);
    }

    await this.deps.projects.upsertContributor(project.id, userId);
    return { projectId: project.id, userId, role: MemberRole.CONTRIBUTOR };
  }

  async archive(projectId: string, userId: string) {
    await this.deps.projectAccess.requireWritableOwner(projectId, userId);
    const archived = await this.deps.projects.archive(projectId);
    await this.deps.auditService.record(projectId, userId, AuditAction.PROJECT_ARCHIVED);
    return this.toProjectDto(archived);
  }

  async delete(projectId: string, userId: string) {
    await this.deps.projectAccess.requireOwner(projectId, userId);
    await this.deps.projects.delete(projectId);
  }

  async listAuditLogs(projectId: string, userId: string, query: PaginationQuery) {
    await this.deps.projectAccess.requireMember(projectId, userId);
    return this.deps.auditService.listForProject(projectId, query);
  }

  private async assertCanInvite(projectId: string, ownerId: string, email: string): Promise<void> {
    const userLookup = await this.deps.users.findByEmail(email);
    if (!userLookup.found) {
      return;
    }
    const userId = userLookup.record.id;
    if (userId === ownerId) {
      throw new ForbiddenError(ERROR_MESSAGES.OWNER_ALREADY_MEMBER);
    }
    const membership = await this.deps.projects.findMembership(projectId, userId);
    if (membership.found) {
      throw new ConflictError(ERROR_MESSAGES.CONTRIBUTOR_ALREADY_MEMBER);
    }
  }

  private async ensureInviteKey(projectId: string) {
    const existing = await this.deps.projects.readInvite(projectId);
    if (existing && !isInviteKeyExpired(existing.expiresAt, new Date()) && existing.expiresAt) {
      const inviteKey = this.revealInviteKey(existing);
      if (inviteKey) {
        await this.migrateLegacyInvite(projectId, existing, inviteKey, existing.expiresAt);
        return { inviteKey, expiresAt: existing.expiresAt };
      }
    }
    return this.rotateInviteKey(projectId);
  }

  private async rotateInviteKey(projectId: string) {
    const inviteKey = createInviteKey();
    const expiresAt = inviteKeyExpiry(new Date());
    await this.persistInviteKey(projectId, inviteKey, expiresAt);
    return { inviteKey, expiresAt };
  }

  private async findProjectByInviteKey(inviteKey: string) {
    const hashed = await this.deps.projects.findByInviteLookup(
      this.deps.inviteKeyProtector.lookupHash(inviteKey),
    );
    if (hashed.found) {
      return hashed;
    }

    const legacy = await this.deps.projects.findByLegacyInviteKey(inviteKey);
    if (!legacy.found) {
      return legacy;
    }

    const stored = await this.deps.projects.readInvite(legacy.record.id);
    if (stored?.expiresAt) {
      await this.persistInviteKey(legacy.record.id, inviteKey, stored.expiresAt);
    }
    return legacy;
  }

  private revealInviteKey(stored: {
    lookupHash: string;
    cipher: string | null;
  }): string | null {
    return this.deps.inviteKeyProtector.reveal({
      lookupHash: stored.lookupHash,
      cipher: stored.cipher,
    });
  }

  private async migrateLegacyInvite(
    projectId: string,
    stored: { cipher: string | null },
    inviteKey: string,
    expiresAt: Date,
  ) {
    if (stored.cipher) {
      return;
    }
    await this.persistInviteKey(projectId, inviteKey, expiresAt);
  }

  private persistInviteKey(projectId: string, inviteKey: string, expiresAt: Date) {
    return this.deps.projects.saveInviteKey({
      projectId,
      lookupHash: this.deps.inviteKeyProtector.lookupHash(inviteKey),
      cipher: this.deps.inviteKeyProtector.encrypt(inviteKey),
      expiresAt,
    });
  }

  private toProjectDto(project: {
    id: string;
    name: string;
    ecosystem: ProjectDto["ecosystem"];
    archived: boolean;
    contributorPackagePermission: ProjectDto["contributorPackagePermission"];
    createdAt: Date;
    updatedAt: Date;
  }): ProjectDto {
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

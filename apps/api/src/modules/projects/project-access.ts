import { MemberRole, type ContributorPackagePermission } from "@sscs/shared";
import { ERROR_MESSAGES } from "../../constants/index.js";
import { ForbiddenError, NotFoundError } from "../../errors/app-error.js";
import type { ProjectRepository } from "../../repositories/project-repository.js";

export type ProjectAccess = {
  projectId: string;
  ownerId: string;
  role: MemberRole;
  archived: boolean;
  name: string;
  contributorPackagePermission: ContributorPackagePermission;
};

export class ProjectAccessService {
  constructor(private readonly projects: ProjectRepository) {}

  async requireMember(projectId: string, userId: string): Promise<ProjectAccess> {
    const membershipLookup = await this.projects.findMembership(projectId, userId);
    if (!membershipLookup.found) {
      throw new NotFoundError(ERROR_MESSAGES.PROJECT_NOT_FOUND);
    }

    const membership = membershipLookup.record;
    return {
      projectId: membership.project.id,
      ownerId: membership.project.ownerId,
      role: membership.role,
      archived: membership.project.archived,
      name: membership.project.name,
      contributorPackagePermission: membership.project.contributorPackagePermission,
    };
  }

  async requireOwner(projectId: string, userId: string): Promise<ProjectAccess> {
    const access = await this.requireMember(projectId, userId);
    if (access.role !== MemberRole.OWNER) {
      throw new ForbiddenError(ERROR_MESSAGES.OWNER_ONLY);
    }
    return access;
  }

  async requireWritableMember(projectId: string, userId: string): Promise<ProjectAccess> {
    const access = await this.requireMember(projectId, userId);
    this.assertWritable(access);
    return access;
  }

  async requireWritableOwner(projectId: string, userId: string): Promise<ProjectAccess> {
    const access = await this.requireOwner(projectId, userId);
    this.assertWritable(access);
    return access;
  }

  private assertWritable(access: ProjectAccess): void {
    if (access.archived) {
      throw new ForbiddenError(ERROR_MESSAGES.ARCHIVED_PROJECT);
    }
  }
}

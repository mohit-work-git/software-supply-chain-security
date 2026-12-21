import type { ContributorPackagePermission, MemberRole } from "@sscs/shared";
import { ForbiddenError, NotFoundError } from "../../errors/app-error.js";
import type { ProjectRepository } from "../../repositories/project-repository.js";

export type ProjectAccess = {
  projectId: string;
  ownerId: string;
  role: (typeof MemberRole)[keyof typeof MemberRole];
  archived: boolean;
  name: string;
  contributorPackagePermission: (typeof ContributorPackagePermission)[keyof typeof ContributorPackagePermission];
};

export class ProjectAccessService {
  constructor(private readonly projects: ProjectRepository) {}

  async requireMember(projectId: string, userId: string): Promise<ProjectAccess> {
    const membershipLookup = await this.projects.findMembership(projectId, userId);

    if (!membershipLookup.found) {
      throw new NotFoundError("Project not found");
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

    if (access.role !== "OWNER") {
      throw new ForbiddenError("Only the project owner can do this");
    }

    return access;
  }
}

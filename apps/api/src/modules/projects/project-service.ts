import type { ContributorPackagePermission } from "@sscs/shared";
import { AuditAction } from "@sscs/shared";
import { ConflictError, NotFoundError } from "../../errors/app-error.js";
import type { ProjectRepository } from "../../repositories/project-repository.js";
import type { AuditService } from "../audit/audit-service.js";
import type { ProjectAccessService } from "./project-access.js";

type CreateProjectInput = {
  name: string;
  contributorPackagePermission: ContributorPackagePermission;
};

export type ProjectServiceDependencies = {
  projects: ProjectRepository;
  projectAccess: ProjectAccessService;
  auditService: AuditService;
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

  async archive(projectId: string, userId: string) {
    await this.deps.projectAccess.requireOwner(projectId, userId);
    const project = await this.deps.projects.archive(projectId);
    return this.toProjectDto(project);
  }

  async delete(projectId: string, userId: string) {
    await this.deps.projectAccess.requireOwner(projectId, userId);
    await this.deps.projects.delete(projectId);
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

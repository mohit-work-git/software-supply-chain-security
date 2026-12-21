import type { Request, Response } from "express";
import { readUserId } from "../../middleware/require-auth.js";
import type { AuditService } from "../audit/audit-service.js";
import type { ProjectAccessService } from "./project-access.js";
import type { ProjectService } from "./project-service.js";

export type ProjectControllerDependencies = {
  projectService: ProjectService;
  projectAccess: ProjectAccessService;
  auditService: AuditService;
};

export class ProjectController {
  constructor(private readonly deps: ProjectControllerDependencies) {}

  create = async (request: Request, response: Response): Promise<void> => {
    const project = await this.deps.projectService.create(readUserId(request), {
      name: request.body.name,
      contributorPackagePermission: request.body.contributorPackagePermission,
    });
    response.status(201).json(project);
  };

  list = async (request: Request, response: Response): Promise<void> => {
    const projects = await this.deps.projectService.listForUser(readUserId(request));
    response.json(projects);
  };

  get = async (request: Request, response: Response): Promise<void> => {
    const project = await this.deps.projectService.getForUser(
      String(request.params.projectId),
      readUserId(request),
    );
    response.json(project);
  };

  rename = async (request: Request, response: Response): Promise<void> => {
    const project = await this.deps.projectService.rename(
      String(request.params.projectId),
      readUserId(request),
      request.body.name,
    );
    response.json(project);
  };

  listAuditLogs = async (request: Request, response: Response): Promise<void> => {
    const projectId = String(request.params.projectId);
    await this.deps.projectAccess.requireOwner(projectId, readUserId(request));
    response.json(await this.deps.auditService.listForProject(projectId));
  };

  delete = async (request: Request, response: Response): Promise<void> => {
    await this.deps.projectService.delete(
      String(request.params.projectId),
      readUserId(request),
    );
    response.status(204).send();
  };

  archive = async (request: Request, response: Response): Promise<void> => {
    const project = await this.deps.projectService.archive(
      String(request.params.projectId),
      readUserId(request),
    );
    response.json(project);
  };
}

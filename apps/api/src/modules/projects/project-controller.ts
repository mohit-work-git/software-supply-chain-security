import type { Request, Response } from "express";
import { readUserId } from "../../middleware/require-auth.js";
import type { DependencyIngestionService } from "../dependencies/ingestion-service.js";
import type { AuditService } from "../audit/audit-service.js";
import type { FindingService } from "../findings/finding-service.js";
import type { VulnerabilityScanService } from "../scans/scan-service.js";
import type { ProjectAccessService } from "./project-access.js";
import type { ProjectService } from "./project-service.js";

export type ProjectControllerDependencies = {
  projectService: ProjectService;
  ingestionService: DependencyIngestionService;
  scanService: VulnerabilityScanService;
  findingService: FindingService;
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

  importManifest = async (request: Request, response: Response): Promise<void> => {
    const result = await this.deps.ingestionService.importManifest(readUserId(request), {
      name: request.body.name,
      packageJson: request.body.packageJson,
      packageLock: request.body.packageLock,
      contributorPackagePermission: request.body.contributorPackagePermission,
    });
    response.status(201).json(result);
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

  listScans = async (request: Request, response: Response): Promise<void> => {
    const scans = await this.deps.scanService.listForUser(
      String(request.params.projectId),
      readUserId(request),
    );
    response.json(scans);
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

  listDependencies = async (request: Request, response: Response): Promise<void> => {
    const projectId = String(request.params.projectId);
    await this.deps.projectAccess.requireMember(projectId, readUserId(request));
    response.json(await this.deps.ingestionService.listCurrent(projectId));
  };

  scan = async (request: Request, response: Response): Promise<void> => {
    const result = await this.deps.scanService.scanProjectForUser(
      String(request.params.projectId),
      readUserId(request),
    );
    response.status(201).json(result);
  };

  listFindings = async (request: Request, response: Response): Promise<void> => {
    const query = response.locals.validatedQuery as {
      status?: string;
      scope?: string;
      package?: string;
      packageName?: string;
    };
    const findings = await this.deps.findingService.list(
      String(request.params.projectId),
      readUserId(request),
      {
        status: query.status,
        scope: query.scope,
        packageName: query.packageName ?? query.package,
      },
    );
    response.json(findings);
  };
}

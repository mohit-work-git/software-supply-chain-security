import type { Request, Response } from "express";
import { HTTP_STATUS } from "../../constants/index.js";
import { readPaginationQuery } from "../../http/pagination.js";
import { readUserId } from "../../middleware/require-auth.js";
import type { PackageChangeService } from "../approvals/package-change-service.js";
import { PACKAGE_CHANGE_STATUS } from "../dependencies/dependency-constants.js";
import type { DependencyIngestionService } from "../dependencies/ingestion-service.js";
import type { FindingService } from "../findings/finding-service.js";
import type { VulnerabilityScanService } from "../scans/scan-service.js";
import type { ProjectAccessService } from "./project-access.js";
import type { ProjectService } from "./project-service.js";

export type ProjectControllerDependencies = {
  projectService: ProjectService;
  ingestionService: DependencyIngestionService;
  packageChangeService: PackageChangeService;
  scanService: VulnerabilityScanService;
  findingService: FindingService;
  projectAccess: ProjectAccessService;
};

export class ProjectController {
  constructor(private readonly deps: ProjectControllerDependencies) {}

  create = async (request: Request, response: Response): Promise<void> => {
    const project = await this.deps.projectService.create(readUserId(request), {
      name: request.body.name,
      contributorPackagePermission: request.body.contributorPackagePermission,
    });
    response.status(HTTP_STATUS.CREATED).json(project);
  };

  list = async (request: Request, response: Response): Promise<void> => {
    response.json(
      await this.deps.projectService.listForUser(
        readUserId(request),
        readPaginationQuery(response.locals.validatedQuery),
      ),
    );
  };

  importManifest = async (request: Request, response: Response): Promise<void> => {
    const result = await this.deps.ingestionService.importManifest(readUserId(request), {
      name: request.body.name,
      packageJson: request.body.packageJson,
      packageLock: request.body.packageLock,
      contributorPackagePermission: request.body.contributorPackagePermission,
    });
    response.status(HTTP_STATUS.CREATED).json(result);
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

  listContributors = async (request: Request, response: Response): Promise<void> => {
    const members = await this.deps.projectService.listContributors(
      String(request.params.projectId),
      readUserId(request),
      readPaginationQuery(response.locals.validatedQuery),
    );
    response.json(members);
  };

  removeContributor = async (request: Request, response: Response): Promise<void> => {
    await this.deps.projectService.removeContributor(
      String(request.params.projectId),
      readUserId(request),
      String(request.params.userId),
    );
    response.status(HTTP_STATUS.NO_CONTENT).send();
  };

  inviteContributor = async (request: Request, response: Response): Promise<void> => {
    const membership = await this.deps.projectService.inviteContributor(
      String(request.params.projectId),
      readUserId(request),
      request.body.email,
    );
    response.status(HTTP_STATUS.CREATED).json(membership);
  };

  rotateInviteKey = async (request: Request, response: Response): Promise<void> => {
    const invite = await this.deps.projectService.rotateInviteKeyForOwner(
      String(request.params.projectId),
      readUserId(request),
    );
    response.json(invite);
  };

  listScans = async (request: Request, response: Response): Promise<void> => {
    const scans = await this.deps.scanService.listForUser(
      String(request.params.projectId),
      readUserId(request),
      readPaginationQuery(response.locals.validatedQuery),
    );
    response.json(scans);
  };

  listAuditLogs = async (request: Request, response: Response): Promise<void> => {
    response.json(
      await this.deps.projectService.listAuditLogs(
        String(request.params.projectId),
        readUserId(request),
        readPaginationQuery(response.locals.validatedQuery),
      ),
    );
  };

  getInviteKey = async (request: Request, response: Response): Promise<void> => {
    const invite = await this.deps.projectService.getInviteKey(
      String(request.params.projectId),
      readUserId(request),
    );
    response.json(invite);
  };

  emailInviteKey = async (request: Request, response: Response): Promise<void> => {
    const invite = await this.deps.projectService.emailInviteKey(
      String(request.params.projectId),
      readUserId(request),
      request.body.email,
    );
    response.status(HTTP_STATUS.CREATED).json(invite);
  };

  joinWithInviteKey = async (request: Request, response: Response): Promise<void> => {
    const membership = await this.deps.projectService.joinWithInviteKey(
      readUserId(request),
      request.body.inviteKey,
    );
    response.status(HTTP_STATUS.CREATED).json(membership);
  };

  delete = async (request: Request, response: Response): Promise<void> => {
    await this.deps.projectService.delete(String(request.params.projectId), readUserId(request));
    response.status(HTTP_STATUS.NO_CONTENT).send();
  };

  updateManifest = async (request: Request, response: Response): Promise<void> => {
    const result = await this.deps.packageChangeService.submit(
      String(request.params.projectId),
      readUserId(request),
      {
        packageJson: request.body.packageJson,
        packageLock: request.body.packageLock,
      },
    );
    const statusCode =
      result.status === PACKAGE_CHANGE_STATUS.PENDING ? HTTP_STATUS.ACCEPTED : HTTP_STATUS.OK;
    response.status(statusCode).json(result);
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
    response.json(
      await this.deps.ingestionService.listCurrent(
        projectId,
        readPaginationQuery(response.locals.validatedQuery),
      ),
    );
  };

  scan = async (request: Request, response: Response): Promise<void> => {
    const result = await this.deps.scanService.scanProjectForUser(
      String(request.params.projectId),
      readUserId(request),
    );
    response.status(HTTP_STATUS.CREATED).json(result);
  };

  listFindings = async (request: Request, response: Response): Promise<void> => {
    const query = response.locals.validatedQuery as {
      status?: "OPEN" | "IGNORED" | "FIXED" | "RESOLVED";
      scope?: "PROD" | "DEV";
      package?: string;
      packageName?: string;
      page: number;
      limit: number;
    };
    const findings = await this.deps.findingService.list({
      projectId: String(request.params.projectId),
      userId: readUserId(request),
      filters: {
        status: query.status,
        scope: query.scope,
        packageName: query.packageName ?? query.package,
      },
      query: { page: query.page, limit: query.limit },
    });
    response.json(findings);
  };
}

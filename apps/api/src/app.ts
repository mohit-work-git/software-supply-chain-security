import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { EmailNotificationService } from "./adapters/email/email-notification-service.js";
import type { INotificationService } from "./adapters/email/notification-service.js";
import { NpmRegistryClient } from "./adapters/npm-registry/npm-registry-client.js";
import { OsvVulnerabilitySource } from "./adapters/osv/osv-vulnerability-source.js";
import { env } from "./config/env.js";
import { PasswordHasher } from "./crypto/password-hasher.js";
import { TokenService } from "./crypto/token-service.js";
import { prisma } from "./db/prisma.js";
import { logger } from "./logger/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFoundHandler } from "./middleware/not-found-handler.js";
import { AlertService } from "./modules/alerts/alert-service.js";
import { AuditService } from "./modules/audit/audit-service.js";
import { AuthController } from "./modules/auth/auth-controller.js";
import { createAuthRouter } from "./modules/auth/auth-routes.js";
import { AuthService } from "./modules/auth/auth-service.js";
import { DependencyIngestionService } from "./modules/dependencies/ingestion-service.js";
import { VersionResolutionService } from "./modules/dependencies/version-resolution-service.js";
import { FindingController } from "./modules/findings/finding-controller.js";
import { FindingService } from "./modules/findings/finding-service.js";
import { createFindingRouter } from "./modules/findings/finding-routes.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { ProjectAccessService } from "./modules/projects/project-access.js";
import { ProjectController } from "./modules/projects/project-controller.js";
import { createProjectRouter } from "./modules/projects/project-routes.js";
import { ProjectService } from "./modules/projects/project-service.js";
import { ScanFindingSynchronizer } from "./modules/scans/scan-finding-synchronizer.js";
import { VulnerabilityScanService } from "./modules/scans/scan-service.js";
import { createPrismaRepositories } from "./repositories/create-prisma-repositories.js";

export function createApp(
  emailNotificationService: INotificationService = new EmailNotificationService(env),
) {
  const app = express();
  const repositories = createPrismaRepositories(prisma);
  const passwordHasher = new PasswordHasher(env.bcryptRounds);
  const tokenService = new TokenService(env.jwtSecret, env.jwtExpiresIn);
  const auditService = new AuditService(repositories.auditLogs);
  const projectAccess = new ProjectAccessService(repositories.projects);
  const alertService = new AlertService();
  const vulnerabilitySource = new OsvVulnerabilitySource(env.osvBaseUrl);
  const findingSynchronizer = new ScanFindingSynchronizer(
    repositories.advisories,
    repositories.findings,
    alertService,
  );
  const scanService = new VulnerabilityScanService({
    projects: repositories.projects,
    dependencies: repositories.dependencies,
    scanRuns: repositories.scanRuns,
    vulnerabilitySource,
    findingSynchronizer,
    projectAccess,
    alertService,
    auditService,
  });
  const versionResolution = new VersionResolutionService(
    new NpmRegistryClient(env.npmRegistryUrl),
  );
  const ingestionService = new DependencyIngestionService({
    projects: repositories.projects,
    dependencies: repositories.dependencies,
    versionResolution,
    scanService,
    alertService,
    auditService,
  });
  const findingService = new FindingService(
    repositories.findings,
    projectAccess,
    auditService,
  );
  const authService = new AuthService(
    repositories.users,
    repositories.loginOtps,
    passwordHasher,
    tokenService,
    emailNotificationService,
    repositories.projects,
  );
  const projectService = new ProjectService({
    projects: repositories.projects,
    projectAccess,
    auditService,
  });

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));
  app.use(pinoHttp({ logger }));

  app.use("/api/health", healthRouter);
  app.use(
    "/api/auth",
    createAuthRouter(new AuthController(authService), tokenService, repositories.users),
  );
  app.use(
    "/api/projects",
    createProjectRouter({
      tokenService,
      users: repositories.users,
      projectController: new ProjectController({
        projectService,
        ingestionService,
        scanService,
        findingService,
        projectAccess,
        auditService,
      }),
    }),
  );
  app.use(
    "/api/findings",
    createFindingRouter(
      tokenService,
      repositories.users,
      new FindingController(findingService),
    ),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, scanService, projects: repositories.projects };
}

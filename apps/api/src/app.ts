import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { EmailNotificationService } from "./adapters/email/email-notification-service.js";
import type { INotificationService } from "./adapters/email/notification-service.js";
import { NpmRegistryClient } from "./adapters/npm-registry/npm-registry-client.js";
import { OsvVulnerabilitySource } from "./adapters/osv/osv-vulnerability-source.js";
import { createAiService } from "./adapters/ai/create-ai-service.js";
import { env } from "./config/env.js";
import { PasswordHasher } from "./crypto/password-hasher.js";
import { TokenService } from "./crypto/token-service.js";
import { prisma } from "./db/prisma.js";
import { RescanJob } from "./jobs/rescan-job.js";
import { logger } from "./logger/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFoundHandler } from "./middleware/not-found-handler.js";
import { AlertController } from "./modules/alerts/alert-controller.js";
import { AlertService } from "./modules/alerts/alert-service.js";
import { createAlertRouter } from "./modules/alerts/alert-routes.js";
import { ApprovalController } from "./modules/approvals/approval-controller.js";
import { PackageChangeService } from "./modules/approvals/package-change-service.js";
import { createApprovalRouter } from "./modules/approvals/approval-routes.js";
import { NotificationController } from "./modules/notifications/notification-controller.js";
import { NotificationService } from "./modules/notifications/notification-service.js";
import { createNotificationRouter } from "./modules/notifications/notification-routes.js";
import { AiController } from "./modules/ai/ai-controller.js";
import { FindingInsightService } from "./modules/ai/finding-insight-service.js";
import { createAiRouter } from "./modules/ai/ai-routes.js";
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
import { JobController } from "./modules/jobs/job-controller.js";
import { createJobRouter } from "./modules/jobs/job-routes.js";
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
  const alertService = new AlertService(repositories.alerts, emailNotificationService);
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
  const packageChangeService = new PackageChangeService({
    packageChanges: repositories.packageChanges,
    projectAccess,
    ingestionService,
    alertService,
    auditService,
  });
  const notificationService = new NotificationService(
    alertService,
    packageChangeService,
  );
  const findingService = new FindingService(
    repositories.findings,
    projectAccess,
    auditService,
  );
  const insightService = new FindingInsightService(
    repositories.projects,
    findingService,
    createAiService(env),
  );
  const authService = new AuthService(
    repositories.users,
    repositories.loginOtps,
    repositories.pendingRegistrations,
    passwordHasher,
    tokenService,
    emailNotificationService,
    repositories.projects,
  );
  const projectService = new ProjectService({
    projects: repositories.projects,
    users: repositories.users,
    projectAccess,
    auditService,
    emailNotificationService,
  });

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));
  app.use(pinoHttp({ logger }));

  app.use("/api/health", healthRouter);
  app.use(
    "/api/jobs",
    createJobRouter(
      new JobController(
        new RescanJob(repositories.projects, scanService, env.rescanIntervalHours),
        env.cronSecret,
      ),
    ),
  );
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
        packageChangeService,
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
      new FindingController(findingService, insightService),
    ),
  );
  app.use(
    "/api/alerts",
    createAlertRouter(tokenService, repositories.users, new AlertController(alertService)),
  );
  app.use(
    "/api/approvals",
    createApprovalRouter(
      tokenService,
      repositories.users,
      new ApprovalController(packageChangeService),
    ),
  );
  app.use(
    "/api/notifications",
    createNotificationRouter(
      tokenService,
      repositories.users,
      new NotificationController(notificationService),
    ),
  );
  app.use(
    "/api/ai",
    createAiRouter(tokenService, repositories.users, new AiController(insightService)),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, scanService, projects: repositories.projects };
}

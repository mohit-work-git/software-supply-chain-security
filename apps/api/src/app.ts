import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { EmailNotificationService } from "./adapters/email/email-notification-service.js";
import type { INotificationService } from "./adapters/email/notification-service.js";
import { NpmRegistryClient } from "./adapters/npm-registry/npm-registry-client.js";
import type { IPackageRegistry } from "./adapters/npm-registry/package-registry.js";
import { OsvVulnerabilitySource } from "./adapters/osv/osv-vulnerability-source.js";
import type { IVulnerabilitySource } from "./adapters/osv/vulnerability-source.js";
import { env } from "./config/env.js";
import { AI_RATE_LIMIT_MAX, AI_RATE_LIMIT_WINDOW_MS, API_PATHS, JSON_BODY_LIMIT } from "./constants/index.js";
import { InviteKeyMigrator } from "./crypto/invite-key-migrator.js";
import { InviteKeyProtector, LegacyJwtInviteKeyProtector } from "./crypto/invite-key-protector.js";
import { PasswordHasher } from "./crypto/password-hasher.js";
import { TokenService } from "./crypto/token-service.js";
import { prisma } from "./db/prisma.js";
import { RescanJob } from "./jobs/rescan-job.js";
import { logger } from "./logger/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFoundHandler } from "./middleware/not-found-handler.js";
import { AlertController } from "./modules/alerts/alert-controller.js";
import { createAlertRouter } from "./modules/alerts/alert-routes.js";
import { AlertService } from "./modules/alerts/alert-service.js";
import { ApprovalController } from "./modules/approvals/approval-controller.js";
import { createApprovalRouter } from "./modules/approvals/approval-routes.js";
import { PackageChangeService } from "./modules/approvals/package-change-service.js";
import { AuditService } from "./modules/audit/audit-service.js";
import { AccountService } from "./modules/auth/account-service.js";
import { AuthController } from "./modules/auth/auth-controller.js";
import { createAuthRouter } from "./modules/auth/auth-routes.js";
import { LoginService } from "./modules/auth/login-service.js";
import { PasswordResetService } from "./modules/auth/password-reset-service.js";
import { RegistrationService } from "./modules/auth/registration-service.js";
import { DependencyIngestionService } from "./modules/dependencies/ingestion-service.js";
import { VersionResolutionService } from "./modules/dependencies/version-resolution-service.js";
import { GeminiVulnerabilityExplainer } from "./adapters/gemini/gemini-vulnerability-explainer.js";
import {
  DisabledVulnerabilityExplainer,
  type IVulnerabilityExplainer,
} from "./adapters/gemini/vulnerability-explainer.js";
import { createMemoryRateLimiter } from "./middleware/rate-limit.js";
import { FindingExplanationController } from "./modules/findings/finding-explanation-controller.js";
import { FindingExplanationService } from "./modules/findings/finding-explanation-service.js";
import { PrismaFindingExplanationRepository } from "./repositories/finding-explanation-repository.js";
import { FindingController } from "./modules/findings/finding-controller.js";
import { createFindingRouter } from "./modules/findings/finding-routes.js";
import { FindingService } from "./modules/findings/finding-service.js";
import { createHealthRouter } from "./modules/health/health-routes.js";
import { HealthService } from "./modules/health/health-service.js";
import { JobController } from "./modules/jobs/job-controller.js";
import { createJobRouter } from "./modules/jobs/job-routes.js";
import { NotificationController } from "./modules/notifications/notification-controller.js";
import { createNotificationRouter } from "./modules/notifications/notification-routes.js";
import { NotificationInboxService } from "./modules/notifications/notification-service.js";
import { ProjectAccessService } from "./modules/projects/project-access.js";
import { ProjectController } from "./modules/projects/project-controller.js";
import { createProjectRouter } from "./modules/projects/project-routes.js";
import { ProjectService } from "./modules/projects/project-service.js";
import { VulnerabilityScanService } from "./modules/scans/scan-service.js";
import { createPrismaRepositories } from "./repositories/create-prisma-repositories.js";

export type AppOverrides = {
  emailNotificationService?: INotificationService;
  vulnerabilitySource?: IVulnerabilitySource;
  packageRegistry?: IPackageRegistry;
  vulnerabilityExplainer?: IVulnerabilityExplainer;
};

export function createApp(overrides: AppOverrides = {}) {
  const app = express();
  const repositories = createPrismaRepositories(prisma);
  const passwordHasher = new PasswordHasher(env.bcryptRounds);
  const tokenService = new TokenService(env.jwtSecret, env.jwtExpiresIn);
  const emailNotificationService =
    overrides.emailNotificationService ?? new EmailNotificationService(env);
  const auditService = new AuditService(repositories.auditLogs);
  const projectAccess = new ProjectAccessService(repositories.projects);
  const alertService = new AlertService(repositories.alerts, emailNotificationService);
  const vulnerabilitySource =
    overrides.vulnerabilitySource ?? new OsvVulnerabilitySource(env.osvBaseUrl);
  const scanService = new VulnerabilityScanService({
    prisma,
    projects: repositories.projects,
    dependencies: repositories.dependencies,
    scanRuns: repositories.scanRuns,
    vulnerabilitySource,
    projectAccess,
    alertService,
    auditService,
  });
  const versionResolution = new VersionResolutionService(
    overrides.packageRegistry ?? new NpmRegistryClient(env.npmRegistryUrl),
  );
  const ingestionService = new DependencyIngestionService({
    prisma,
    projects: repositories.projects,
    dependencies: repositories.dependencies,
    versionResolution,
    scanService,
    alertService,
    auditService,
  });
  const packageChangeService = new PackageChangeService({
    prisma,
    packageChanges: repositories.packageChanges,
    projectAccess,
    ingestionService,
    scanService,
    alertService,
    auditService,
  });
  const notificationService = new NotificationInboxService(alertService, packageChangeService);
  const findingService = new FindingService(repositories.findings, projectAccess, auditService);
  const explanationService = new FindingExplanationService({
    findings: new PrismaFindingExplanationRepository(prisma),
    projectAccess,
    explainer: overrides.vulnerabilityExplainer ?? createVulnerabilityExplainer(),
    limiter: createMemoryRateLimiter(AI_RATE_LIMIT_WINDOW_MS, AI_RATE_LIMIT_MAX),
  });
  const registrationService = new RegistrationService({
    prisma,
    users: repositories.users,
    pendingRegistrations: repositories.pendingRegistrations,
    passwordHasher,
    tokenService,
    emailNotificationService,
  });
  const loginService = new LoginService({
    users: repositories.users,
    loginOtps: repositories.loginOtps,
    passwordHasher,
    tokenService,
    emailNotificationService,
  });
  const passwordResetService = new PasswordResetService({
    prisma,
    users: repositories.users,
    loginOtps: repositories.loginOtps,
    passwordHasher,
    emailNotificationService,
  });
  const accountService = new AccountService(prisma, repositories.users, passwordHasher);
  const projectService = new ProjectService({
    projects: repositories.projects,
    users: repositories.users,
    projectAccess,
    auditService,
    emailNotificationService,
    inviteKeyProtector: new InviteKeyProtector(env.inviteSecret),
  });
  const inviteKeyMigrator = new InviteKeyMigrator(
    repositories.projects,
    new InviteKeyProtector(env.inviteSecret),
    new LegacyJwtInviteKeyProtector(env.jwtSecret),
  );
  const rescanJob = new RescanJob(repositories.projects, scanService, env.rescanIntervalHours);

  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(pinoHttp({ logger }));

  app.use(API_PATHS.HEALTH, createHealthRouter(new HealthService(prisma)));
  app.use(API_PATHS.JOBS, createJobRouter(new JobController(rescanJob, env.cronSecret)));
  app.use(
    API_PATHS.AUTH,
    createAuthRouter({
      controller: new AuthController({
        registrationService,
        loginService,
        passwordResetService,
        accountService,
      }),
      tokenService,
      users: repositories.users,
    }),
  );
  app.use(
    API_PATHS.PROJECTS,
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
      }),
    }),
  );
  app.use(
    API_PATHS.FINDINGS,
    createFindingRouter({
      tokenService,
      users: repositories.users,
      controller: new FindingController(findingService),
      explanationController: new FindingExplanationController(explanationService),
    }),
  );
  app.use(
    API_PATHS.ALERTS,
    createAlertRouter({
      tokenService,
      users: repositories.users,
      controller: new AlertController(alertService),
    }),
  );
  app.use(
    API_PATHS.APPROVALS,
    createApprovalRouter({
      tokenService,
      users: repositories.users,
      controller: new ApprovalController(packageChangeService),
    }),
  );
  app.use(
    API_PATHS.NOTIFICATIONS,
    createNotificationRouter({
      tokenService,
      users: repositories.users,
      controller: new NotificationController(notificationService),
    }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, scanService, projects: repositories.projects, rescanJob, inviteKeyMigrator };
}

function createVulnerabilityExplainer(): IVulnerabilityExplainer {
  if (!env.geminiApiKey) {
    return new DisabledVulnerabilityExplainer();
  }
  return new GeminiVulnerabilityExplainer({
    apiKey: env.geminiApiKey,
    model: env.geminiModel,
  });
}

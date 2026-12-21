import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { EmailNotificationService } from "./adapters/email/email-notification-service.js";
import type { INotificationService } from "./adapters/email/notification-service.js";
import { env } from "./config/env.js";
import { PasswordHasher } from "./crypto/password-hasher.js";
import { TokenService } from "./crypto/token-service.js";
import { prisma } from "./db/prisma.js";
import { logger } from "./logger/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFoundHandler } from "./middleware/not-found-handler.js";
import { AuditService } from "./modules/audit/audit-service.js";
import { AuthController } from "./modules/auth/auth-controller.js";
import { createAuthRouter } from "./modules/auth/auth-routes.js";
import { AuthService } from "./modules/auth/auth-service.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { ProjectAccessService } from "./modules/projects/project-access.js";
import { ProjectController } from "./modules/projects/project-controller.js";
import { createProjectRouter } from "./modules/projects/project-routes.js";
import { ProjectService } from "./modules/projects/project-service.js";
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
        projectAccess,
        auditService,
      }),
    }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app };
}

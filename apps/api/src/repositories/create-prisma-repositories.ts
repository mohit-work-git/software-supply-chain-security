import type { DatabaseClient } from "../db/prisma.js";
import { PrismaAuditRepository } from "./audit-repository.js";
import { PrismaDependencyRepository } from "./dependency-repository.js";
import { PrismaLoginOtpRepository } from "./login-otp-repository.js";
import { PrismaPendingRegistrationRepository } from "./pending-registration-repository.js";
import { PrismaProjectRepository } from "./project-repository.js";
import { PrismaUserRepository } from "./user-repository.js";

export function createPrismaRepositories(prisma: DatabaseClient) {
  return {
    users: new PrismaUserRepository(prisma),
    loginOtps: new PrismaLoginOtpRepository(prisma),
    pendingRegistrations: new PrismaPendingRegistrationRepository(prisma),
    projects: new PrismaProjectRepository(prisma),
    dependencies: new PrismaDependencyRepository(prisma),
    auditLogs: new PrismaAuditRepository(prisma),
  };
}

export type AppRepositories = ReturnType<typeof createPrismaRepositories>;
